import { createClient } from "@supabase/supabase-js";
import { generateReceptionistResponse } from "@/lib/application/ai-receptionist";
import { notifyBusiness } from "@/lib/application/integrations";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/settings/types";
import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from "@/lib/supabase/env";
import type { AIMessage } from "@/lib/ai/types";
import type { ResendEmailReceivedEvent } from "@/lib/integrations/resend-webhook";

function getAdminClient() {
  const { url } = getSupabasePublicEnv();
  return createClient(url, getSupabaseServiceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function mapStatus(status?: string) {
  if (status === "BOOKED") return "BOOKED";
  if (status === "HOT") return "HOT";
  if (status === "QUALIFIED") return "QUALIFIED";
  if (status === "QUALIFYING") return "QUALIFYING";
  return "NEW";
}

function extractEmail(value: string) {
  const match = value.match(/<([^<>\s]+@[^<>\s]+)>/);
  return (match?.[1] || value).trim().toLowerCase();
}

function extractName(value: string, email: string) {
  const match = value.match(/^\s*(.*?)\s*<[^<>]+>\s*$/);
  return (match?.[1] || email.split("@")[0]).trim() || email;
}

async function getReceivedEmail(emailId: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured.");

  const response = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`Unable to retrieve received email (${response.status}).`);
  return (await response.json()) as {
    id?: string;
    from?: string;
    subject?: string;
    text?: string | null;
    html?: string | null;
    message_id?: string;
  };
}

export async function processResendInboundEmail(event: ResendEmailReceivedEvent) {
  const supabase = getAdminClient();
  const businessId = process.env.RESEND_EMAIL_BUSINESS_ID?.trim();
  if (!businessId) throw new Error("RESEND_EMAIL_BUSINESS_ID is not configured.");

  const { data: duplicate, error: duplicateError } = await supabase
    .from("messages")
    .select("id")
    .eq("metadata->>resendEmailId", event.data.email_id)
    .limit(1);
  if (duplicateError) throw new Error("Unable to check email idempotency.");
  if (duplicate?.length) return { status: "duplicate" as const };

  const email = await getReceivedEmail(event.data.email_id);
  const sender = extractEmail(email.from || event.data.from);
  const senderName = extractName(email.from || event.data.from, sender);
  const subject = (email.subject || event.data.subject || "New email").trim();
  const message = (email.text || "").trim() || (email.html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!message) throw new Error("Received email has no usable text content.");

  const { data: foundLead, error: lookupError } = await supabase
    .from("leads")
    .select("id, name, email, phone, status, score")
    .eq("business_id", businessId)
    .eq("email", sender)
    .limit(1)
    .maybeSingle();
  if (lookupError) throw new Error("Unable to find the email lead.");

  let leadId = foundLead?.id;
  if (!leadId) {
    const { data: createdLead, error } = await supabase
      .from("leads")
      .insert({ business_id: businessId, name: senderName, email: sender, source: "email", status: "NEW", score: 0 })
      .select("id")
      .single();
    if (error || !createdLead) throw new Error("Unable to create the email lead.");
    leadId = createdLead.id;
  }

  const { data: existingConversation, error: conversationLookupError } = await supabase
    .from("conversations")
    .select("id")
    .eq("business_id", businessId)
    .eq("lead_id", leadId)
    .eq("channel", "email")
    .eq("status", "active")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (conversationLookupError) throw new Error("Unable to find the email conversation.");

  let conversationId = existingConversation?.id;
  if (!conversationId) {
    const { data: createdConversation, error } = await supabase
      .from("conversations")
      .insert({ business_id: businessId, lead_id: leadId, channel: "email", status: "active" })
      .select("id")
      .single();
    if (error || !createdConversation) throw new Error("Unable to create the email conversation.");
    conversationId = createdConversation.id;
  }

  const { error: messageError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender: "user",
    message,
    metadata: {
      channel: "email",
      resendEmailId: event.data.email_id,
      messageId: email.message_id || event.data.message_id || null,
      from: sender,
      subject,
    },
  });
  if (messageError) throw new Error("Unable to store the inbound email.");

  const { data: rows, error: historyError } = await supabase
    .from("messages")
    .select("sender, message")
    .eq("conversation_id", conversationId)
    .order("timestamp", { ascending: false })
    .limit(20);
  if (historyError) throw new Error("Unable to load the email conversation history.");

  const history: AIMessage[] = (rows ?? [])
    .reverse()
    .filter((row) => row.sender === "user" || row.sender === "assistant")
    .map((row) => ({ role: row.sender === "user" ? "user" : "assistant", content: row.message }));

  const lead = foundLead || { id: leadId, name: senderName, email: sender, phone: null, status: "NEW", score: 0 };
  const aiResult = await generateReceptionistResponse({
    message,
    history,
    lead: {
      id: lead.id,
      name: lead.name,
      contact: lead.email || lead.phone || sender,
      service: "",
      preferredTime: "",
      notes: "",
      status: mapStatus(lead.status) as "NEW" | "QUALIFYING" | "QUALIFIED" | "HOT" | "BOOKED",
      score: lead.score ?? 0,
      createdAt: new Date().toISOString(),
    },
    business: DEFAULT_BUSINESS_SETTINGS,
  });

  await notifyBusiness(
    {
      businessId,
      recipient: sender,
      subject: subject.toLowerCase().startsWith("re:") ? subject : `Re: ${subject}`,
      message: aiResult.reply,
      replyToMessageId: email.message_id || event.data.message_id,
    },
    "email",
  );

  const { error: replyError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender: "assistant",
    message: aiResult.reply,
    metadata: {
      channel: "email",
      provider: "email",
      aiProvider: aiResult.provider,
      replyToMessageId: email.message_id || event.data.message_id || null,
    },
  });
  if (replyError) throw new Error("Unable to store the email AI reply.");

  const score = typeof aiResult.lead.score === "number" ? Math.max(0, Math.min(100, aiResult.lead.score)) : lead.score ?? 0;
  const status = mapStatus(aiResult.lead.status || lead.status);
  const name = aiResult.lead.name?.trim() || lead.name || senderName;
  const { error: leadUpdateError } = await supabase
    .from("leads")
    .update({ name, email: sender, score, status })
    .eq("id", leadId)
    .eq("business_id", businessId);
  if (leadUpdateError) throw new Error("Unable to update the email lead.");

  return { status: "processed" as const, conversationId, leadId, reply: aiResult.reply };
}
