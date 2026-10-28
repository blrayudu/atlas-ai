import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CONVERSATION_STATUSES, type ConversationStatus } from "@/lib/conversations/types";

export const runtime = "nodejs";

function isConversationStatus(value: unknown): value is ConversationStatus {
  return typeof value === "string" && CONVERSATION_STATUSES.includes(value as ConversationStatus);
}

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const supabase = await createSupabaseServerClient();
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, business_id, lead_id, channel, status, started_at, ended_at")
    .eq("business_id", business.id)
    .order("started_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Unable to load conversations." }, { status: 500 });

  const ids = (conversations ?? []).map((conversation) => conversation.id);
  const { data: messages, error: messagesError } = ids.length
    ? await supabase
        .from("messages")
        .select("id, conversation_id, sender, message, timestamp, metadata")
        .in("conversation_id", ids)
        .order("timestamp", { ascending: true })
    : { data: [], error: null };

  if (messagesError) return NextResponse.json({ error: "Unable to load conversation messages." }, { status: 500 });

  const messagesByConversation = new Map<string, typeof messages>();
  for (const message of messages ?? []) {
    const current = messagesByConversation.get(message.conversation_id) ?? [];
    current.push(message);
    messagesByConversation.set(message.conversation_id, current);
  }

  return NextResponse.json(
    {
      conversations: (conversations ?? []).map((conversation) => ({
        ...conversation,
        messages: messagesByConversation.get(conversation.id) ?? [],
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const leadId = typeof body?.leadId === "string" ? body.leadId : null;
  const channel = typeof body?.channel === "string" && body.channel.trim() ? body.channel.trim() : "MANUAL";

  const supabase = await createSupabaseServerClient();

  if (leadId) {
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id")
      .eq("id", leadId)
      .eq("business_id", business.id)
      .maybeSingle();

    if (leadError) return NextResponse.json({ error: "Unable to validate lead." }, { status: 500 });
    if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  const startedAt = new Date().toISOString();
  const { data: conversation, error } = await supabase
    .from("conversations")
    .insert({
      business_id: business.id,
      lead_id: leadId,
      channel,
      status: "OPEN",
      started_at: startedAt,
    })
    .select("id, business_id, lead_id, channel, status, started_at, ended_at")
    .single();

  if (error) return NextResponse.json({ error: "Unable to create conversation." }, { status: 500 });

  return NextResponse.json({ conversation: { ...conversation, messages: [] } }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const status = body?.status;
  if (!id) return NextResponse.json({ error: "Conversation id is required." }, { status: 400 });
  if (!isConversationStatus(status)) return NextResponse.json({ error: "Invalid conversation status." }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const update = { status, ...(status === "CLOSED" ? { ended_at: new Date().toISOString() } : {}) };
  const { data, error } = await supabase
    .from("conversations")
    .update(update)
    .eq("id", id)
    .eq("business_id", business.id)
    .select("id, business_id, lead_id, channel, status, started_at, ended_at")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Unable to update conversation." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  return NextResponse.json({ conversation: data }, { headers: { "Cache-Control": "no-store" } });
}
