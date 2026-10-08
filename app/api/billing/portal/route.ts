import { NextResponse } from "next/server";

import { createPortalSession } from "@/lib/billing/stripe";
import { getCurrentBusiness } from "@/lib/auth/tenant";

export async function POST() {
  try {
    const business = await getCurrentBusiness();
    if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const session = await createPortalSession(business.id);
    return NextResponse.json({ url: session.url });
  } catch {
    return NextResponse.json({ error: "Unable to open billing portal." }, { status: 500 });
  }
}
