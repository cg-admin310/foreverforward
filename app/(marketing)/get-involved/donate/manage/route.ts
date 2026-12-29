import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/**
 * Where monthly donors change their card or cancel. Stripe's own page: they
 * type their email and Stripe sends a one-time code, so there's no account to
 * keep and nobody can open someone else's. scripts/setup-stripe-donations.ts
 * makes the page and prints its address.
 */
export function GET() {
  return NextResponse.redirect(process.env.STRIPE_DONOR_PORTAL_URL || siteUrl("/contact"), 303);
}
