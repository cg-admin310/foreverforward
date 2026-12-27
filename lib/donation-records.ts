import "server-only";
// Writes donation records for Stripe checkout and its webhook. Kept out of the
// "use server" files on purpose: nothing here checks who is asking, so none of
// it can be callable from a browser.

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, donationThankYouEmail } from "@/lib/resend";
import type { Donation, DonationInsert, DonationFrequency } from "@/types/database";

interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function createDonation(data: {
  donorFirstName: string;
  donorLastName: string;
  donorEmail: string;
  donorPhone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  amount: number;
  frequency: DonationFrequency;
  designation?: string;
  stripePaymentIntentId?: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  paymentStatus?: string;
  campaign?: string;
  source?: string;
  isAnonymous?: boolean;
  notes?: string;
}): Promise<ActionResult<Donation>> {
  try {
    const adminClient = createAdminClient();

    const donationData: DonationInsert = {
      donor_first_name: data.donorFirstName,
      donor_last_name: data.donorLastName,
      donor_email: data.donorEmail,
      donor_phone: data.donorPhone || null,
      address_line1: data.addressLine1 || null,
      address_line2: data.addressLine2 || null,
      city: data.city || null,
      state: data.state || null,
      zip_code: data.zipCode || null,
      amount: data.amount,
      frequency: data.frequency,
      designation: data.designation || null,
      stripe_payment_intent_id: data.stripePaymentIntentId || null,
      stripe_subscription_id: data.stripeSubscriptionId || null,
      stripe_customer_id: data.stripeCustomerId || null,
      payment_status: data.paymentStatus || "pending",
      acknowledgment_sent: false,
      acknowledgment_sent_at: null,
      campaign: data.campaign || null,
      source: data.source || "website",
      is_anonymous: data.isAnonymous || false,
      notes: data.notes || null,
    };

    const { data: donation, error } = await adminClient
      .from("donations")
      .insert(donationData)
      .select()
      .single();

    if (error) {
      console.error("Error creating donation:", error);
      return { success: false, error: error.message };
    }

    revalidatePath("/donations");
    return { success: true, data: donation };
  } catch (error) {
    console.error("Error in createDonation:", error);
    return { success: false, error: "Failed to create donation" };
  }
}

export async function updateDonation(
  id: string,
  data: Partial<{
    paymentStatus: string;
    stripePaymentIntentId: string;
    stripeSubscriptionId: string;
    stripeCustomerId: string;
    acknowledgmentSent: boolean;
    acknowledgmentSentAt: string;
    notes: string;
  }>
): Promise<ActionResult<Donation>> {
  try {
    const adminClient = createAdminClient();

    const updateData: Record<string, unknown> = {};
    if (data.paymentStatus !== undefined) updateData.payment_status = data.paymentStatus;
    if (data.stripePaymentIntentId !== undefined) updateData.stripe_payment_intent_id = data.stripePaymentIntentId;
    if (data.stripeSubscriptionId !== undefined) updateData.stripe_subscription_id = data.stripeSubscriptionId;
    if (data.stripeCustomerId !== undefined) updateData.stripe_customer_id = data.stripeCustomerId;
    if (data.acknowledgmentSent !== undefined) updateData.acknowledgment_sent = data.acknowledgmentSent;
    if (data.acknowledgmentSentAt !== undefined) updateData.acknowledgment_sent_at = data.acknowledgmentSentAt;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const { data: donation, error } = await adminClient
      .from("donations")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating donation:", error);
      return { success: false, error: error.message };
    }

    revalidatePath("/donations");
    return { success: true, data: donation };
  } catch (error) {
    console.error("Error in updateDonation:", error);
    return { success: false, error: "Failed to update donation" };
  }
}

export async function markDonationAcknowledged(
  id: string
): Promise<ActionResult<Donation>> {
  try {
    const adminClient = createAdminClient();

    // First, get the donation details for the email
    const { data: donation, error: fetchError } = await adminClient
      .from("donations")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !donation) {
      console.error("Error fetching donation:", fetchError);
      return { success: false, error: "Donation not found" };
    }

    // Don't send if already acknowledged
    if (donation.acknowledgment_sent) {
      return { success: true, data: donation };
    }

    // Prepare and send the thank you email
    const donorName = `${donation.donor_first_name} ${donation.donor_last_name}`;
    const emailContent = donationThankYouEmail({
      donorName,
      amount: donation.amount,
      donationDate: donation.created_at,
      isRecurring: donation.frequency === "monthly",
      designation: donation.designation || undefined,
      donationId: donation.id,
    });

    const emailResult = await sendEmail({
      to: donation.donor_email,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
      tags: [{ name: "kind", value: "donation-thanks" }],
    });

    if (!emailResult.success) {
      console.error("Failed to send thank you email:", emailResult.error);
      // Continue anyway - we'll mark as acknowledged but note the email failure
    }

    // Update the donation record
    const { data: updatedDonation, error: updateError } = await adminClient
      .from("donations")
      .update({
        acknowledgment_sent: true,
        acknowledgment_sent_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating donation:", updateError);
      return { success: false, error: updateError.message };
    }

    revalidatePath("/donations");
    return { success: true, data: updatedDonation };
  } catch (error) {
    console.error("Error in markDonationAcknowledged:", error);
    return { success: false, error: "Failed to send acknowledgment" };
  }
}
