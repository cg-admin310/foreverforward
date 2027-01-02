import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createDonationCheckout, resolveFund } from "@/lib/stripe";
import { createPendingGift } from "@/lib/donation-records";
import { donorKey } from "@/lib/gifts";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";

// =============================================================================
// VALIDATION SCHEMA
// =============================================================================

const checkoutSchema = z.object({
  amount: z.number().min(1, "Amount must be at least $1").max(999999, "For a gift this size, please contact us so we can help you give it"),
  frequency: z.enum(["one_time", "monthly"]),
  donorEmail: z.string({ error: "Add your email so we can send your receipt" }).trim().email("That email doesn't look right"),
  donorFirstName: z.string({ error: "Add your name" }).trim().min(1, "Add your name"),
  company: z.string().trim().max(200).optional(),
  donorLastName: z.string().optional(),
  donorPhone: z.string().optional(),
  campaign: z.string().optional(),
  designation: z.string().optional(),
  isAnonymous: z.boolean().optional(),
});

// =============================================================================
// POST - CREATE CHECKOUT SESSION
// =============================================================================

export async function POST(request: NextRequest) {
  try {
    // Each try makes a waiting gift row and a payment page, so one visitor gets twenty in ten minutes.
    if (!(await underLimit("give", 20))) return NextResponse.json({ error: SLOW_DOWN }, { status: 429 });
    const body = await request.json();

    // Validate input
    const validationResult = checkoutSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.issues[0].message },
        { status: 400 }
      );
    }

    const {
      amount,
      frequency,
      donorEmail,
      company,
      donorFirstName,
      donorLastName,
      donorPhone,
      campaign,
      designation,
      isAnonymous,
    } = validationResult.data;

    // Get the site URL for redirects
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    // Normalize the designation to a known fund (defaults to "general")
    const fund = resolveFund(designation);

    // Create a pending donation record first
    // The address comes from Stripe, and the amount is replaced with what it charged.
    const { id: donationId } = await createPendingGift({
      donor_first_name: donorFirstName,
      donor_last_name: donorLastName?.trim() || "",
      donor_email: donorKey(donorEmail),
      donor_phone: donorPhone || null,
      company_name: company || null,
      is_corporate: Boolean(company),
      amount,
      frequency,
      campaign: campaign || null,
      designation: fund,
      is_anonymous: isAnonymous ?? false,
      source: "website",
      test_mode: process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ?? false,
    });

    // Create Stripe checkout session
    const { sessionId, clientSecret } = await createDonationCheckout({
      amount,
      frequency,
      fund,
      donorEmail,
      donorName: `${donorFirstName} ${donorLastName ?? ""}`.trim(),
      returnUrl: `${siteUrl}/get-involved/donate/success?session_id={CHECKOUT_SESSION_ID}&donation_id=${donationId}`,
      metadata: {
        donation_id: donationId,
        campaign: campaign || "",
        designation: fund,
      },
    });

    return NextResponse.json({
      success: true,
      sessionId,
      clientSecret,
      donationId,
    });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
