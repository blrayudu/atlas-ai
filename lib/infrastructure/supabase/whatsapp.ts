import { createClient } from "@supabase/supabase-js";
import { generateReceptionistResponse } from "@/lib/application/ai-receptionist";
import { notifyBusiness } from "@/lib/application/integrations";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/settings/types";
import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from "@/lib/supabase/env";
import type { AIMessage } from "@/lib/ai/types";
import type { WhatsAppInboundMessage } from "@/lib/integrations/whatsapp-webhook";

function getAdminClient() {
  const { url } = getSupabasePublicEnv();
  return createClient(url, getSupabaseServiceRoleKey(), { auth: { autoRefreshToken: false, persistSession: false } });
}

function mapStatus(status?: string) {
  if (status === "BOOKED") return "BOOKED";
  if (status === "HOT") return "HOT";
  if (status === "QUALIFIED") return "QUALIFIED";
  if (status === "QUALIFYING") return "QUALIFYING";
  return "NEW";
}

export async function processWhatsAppInboundMessage(input: WhatsAppInboundMessage) {
  const supabase = getAdminClient();
  const businessId = process.env.WHATSAPP_BUSINESS_ID?.trim();
  if (!businessId) throw new Error("WHATSAPP_BUSINESS_ID is not configured.");

  const { data: existing, error: duplicateError } = await supabase.from("messages").select("conversation_id").eq("metadata->>whatsappMessageId", input.id).limit(1);
  if (duplicateError) throw new Error("Unable to check WhatsApp message idempotency.");

  let conversationId: string;
  let leadId: string;

  if (existing?.[0]?.conversation_id) {
    conversationId = existing[0].conversation_id;
    const { data: conversation, error } = await supabase.from("conversations").select("lead_id").eq("id", conversationId).single();
    if (error || !conversation?.lead_id) throw new Error("Unable to resolve the WhatsApp conversation lead.");
    leadId = conversation.lead_id;

    const { data: replies, error: replyError } = await supabase.from("messages").select("id").eq("conversation_id", conversationId).eq("sender", "assistant").eq("metadata->>replyToWhatsAppMessageId", input.id).limit(1);
    if (replyError) throw new Error("Unable to inspect WhatsApp reply state.");
    if (replies?.length) return { status: "duplicate" as const };
  } else {
    const { data: foundLead, error: lookupError } = await supabase.from("leads").select("id").eq("business_id", businessId).eq("phone", input.from).limit(1).maybeSingle();
    if (lookupError) throw new Error("Unable to find the WhatsApp lead.");

    if (foundLead) {
      leadId = foundLead.id;
    } else {
      const { data: createdLead, error } = await supabase.from("leads").insert({ business_id: businessId, name: `WhatsApp ${input.from}`, phone: input.from, source: "whatsapp", status: "NEW", score: 0 }).select("id").single();
      if (error || !createdLead) throw new Error("Unable to create the WhatsApp lead.");
      leadId = createdLead.id;
    }

    const { data: conversation, error } = await supabase.from("conversations").insert({ business_id: businessId, lead_id: leadId, channel: "whatsapp", status: "active" }).select("id").single();
    if (error || !conversation) throw new Error("Unable to create the WhatsApp conversation.");
    conversationId = conversation.id;
  }

  if (!existing?.length) {
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender: "user",
      message: input.text,
      timestamp: input.timestamp ? new Date(Number(input.timestamp) * 1000).toISOString() : new Date().toISOString(),
      metadata: { whatsappMessageId: input.id, channel: "whatsapp", phone: input.from },
    });
    if (error) throw new Error("Unable to store the WhatsApp message.");
  }

  const { data: rows, error: historyError } = await supabase.from("messages").select("sender, message").eq("conversation_id", conversationId).order("timestamp", { ascending: false }).limit(20);
  if (historyError) throw new Error("Unable to load the WhatsApp conversation history.");

  const history: AIMessage[] = (rows ?? []).reverse().filter((row) => row.sender === "user" || row.sender === "assistant").map((row) => ({ role: row.sender === "user" ? "user" : "assistant", content: row.message }));
  const { data: lead } = await supabase.from("leads").select("id, name, email, phone, status, score").eq("id", leadId).single();

  const aiResult = await generateReceptionistResponse({
    message: input.text,
    history,
    lead: lead ? {
      id: lead.id,
      name: lead.name,
      contact: lead.phone || lead.email || "",
      service: "",
      preferredTime: "",
      notes: "",
      status: mapStatus(lead.status) as "NEW" | "QUALIFYING" | "QUALIFIED" | "HOT" | "BOOKED",
      score: lead.score ?? 0,
      createdAt: new Date().toISOString(),
    } : undefined,
    business: DEFAULT_BUSINESS_SETTINGS,
  });

  await notifyBusiness({ businessId, recipient: input.from, subject: "Atlas AI", message: aiResult.reply }, "whatsapp");

  const { error: replyError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender: "assistant",
    message: aiResult.reply,
    metadata: { channel: "whatsapp", provider: "whatsapp", aiProvider: aiResult.provider, replyToWhatsAppMessageId: input.id },
  });
  if (replyError) throw new Error("Unable to store the WhatsApp AI reply.");

  if (lead) {
    const score = typeof aiResult.lead.score === "number" ? Math.max(0, Math.min(100, aiResult.lead.score)) : lead.score ?? 0;
    const status = mapStatus(aiResult.lead.status || lead.status);
    const name = aiResult.lead.name?.trim() || lead.name;
    const { error } = await supabase.from("leads").update({ name, score, status }).eq("id", lead.id).eq("business_id", businessId);
    if (error) throw new Error("Unable to update the WhatsApp lead.");
  }

  return { status: "processed" as const, conversationId, leadId, reply: aiResult.reply };
}
