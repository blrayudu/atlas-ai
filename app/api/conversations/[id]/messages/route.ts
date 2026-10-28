import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Conversation id is required." }, { status: 400 });

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const sender = typeof body?.sender === "string" && body.sender.trim() ? body.sender.trim() : "USER";

  if (!message) return NextResponse.json({ error: "Message is required." }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();

  if (conversationError) return NextResponse.json({ error: "Unable to validate conversation." }, { status: 500 });
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: id,
      sender,
      message,
      timestamp: new Date().toISOString(),
    })
    .select("id, conversation_id, sender, message, timestamp, metadata")
    .single();

  if (error) return NextResponse.json({ error: "Unable to save message." }, { status: 500 });

  return NextResponse.json({ message: data }, { status: 201 });
}
