import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Appointment id is required." }, { status: 400 });

  const supabase = await createSupabaseServerClient();

  const { data: appointment, error: appointmentError } = await supabase
    .from("appointments")
    .select("id, business_id, lead_id, scheduled_at, status")
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();

  if (appointmentError) return NextResponse.json({ error: "Unable to validate appointment." }, { status: 500 });
  if (!appointment) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  if (appointment.status !== "COMPLETED") {
    return NextResponse.json({ error: "Only completed appointments can be converted to customers." }, { status: 409 });
  }

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("id, business_id, name, email, phone, status, source")
    .eq("id", appointment.lead_id)
    .eq("business_id", business.id)
    .maybeSingle();

  if (leadError) return NextResponse.json({ error: "Unable to validate lead." }, { status: 500 });
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (lead.status === "LOST") return NextResponse.json({ error: "A lost lead cannot be converted to a customer." }, { status: 409 });

  const { data: existingCustomer, error: existingCustomerError } = await supabase
    .from("customers")
    .select("id, business_id, lead_id, name, email, phone, status, converted_at, external_reference, metadata, created_at, updated_at")
    .eq("business_id", business.id)
    .eq("lead_id", lead.id)
    .maybeSingle();

  if (existingCustomerError) return NextResponse.json({ error: "Unable to check customer conversion." }, { status: 500 });
  if (existingCustomer) {
    return NextResponse.json({ customer: existingCustomer, alreadyConverted: true });
  }

  const convertedAt = new Date().toISOString();
  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .insert({
      business_id: business.id,
      lead_id: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      status: "ACTIVE",
      converted_at: convertedAt,
      metadata: { conversion: "appointment", appointment_id: appointment.id },
    })
    .select("id, business_id, lead_id, name, email, phone, status, converted_at, external_reference, metadata, created_at, updated_at")
    .single();

  if (customerError) return NextResponse.json({ error: "Unable to create customer." }, { status: 500 });

  const { error: leadUpdateError } = await supabase
    .from("leads")
    .update({ status: "CONVERTED", updated_at: convertedAt })
    .eq("id", lead.id)
    .eq("business_id", business.id);

  if (leadUpdateError) {
    return NextResponse.json({ customer, warning: "Customer created, but the lead status could not be updated." }, { status: 201 });
  }

  const { error: revenueError } = await supabase
    .from("revenue_events")
    .insert({
      business_id: business.id,
      type: "CUSTOMER_CONVERTED",
      occurred_at: convertedAt,
      lead_id: lead.id,
      customer_id: customer.id,
      appointment_id: appointment.id,
      source: lead.source,
      metadata: { conversion: "appointment" },
    });

  if (revenueError) {
    return NextResponse.json({ customer, warning: "Customer converted, but the revenue lifecycle event could not be recorded." }, { status: 201 });
  }

  return NextResponse.json({ customer, converted: true }, { status: 201 });
}
