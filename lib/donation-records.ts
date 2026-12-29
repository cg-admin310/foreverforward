import "server-only";
// Writes gift records for Stripe checkout and its webhook. Kept out of the
// "use server" files on purpose: nothing here checks who is asking, so none of
// it can be callable from a browser.
//
// Everything here can run twice for the same Stripe event and change nothing
// the second time. A failed write throws, so Stripe sends the event again.

import { revalidatePath } from "next/cache";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { sendEmail } from "@/lib/resend";
import { alertStaff } from "@/lib/email/notify";
import { fundLabel, giftReceiptEmail } from "@/lib/email/donations";
import { CONTACT_INFO } from "@/lib/constants";
import { donorKey, donorName, hasEmail, netCash, usd } from "@/lib/gifts";
import type { Donation, DonationInsert, DonationUpdate } from "@/types/database";

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : x?.id ?? null);
const fromUnix = (s: number | null | undefined) => new Date(s ? s * 1000 : Date.now()).toISOString();

/** "Maria De La Cruz" -> Maria / De La Cruz */
function splitName(name: string | null | undefined): { first: string; last: string } | null {
  const [first, ...rest] = (name ?? "").trim().split(/\s+/);
  return first ? { first, last: rest.join(" ") } : null;
}

function must<T>(res: { data: T; error: { message: string } | null }, doing: string): T {
  if (res.error) throw new Error(`${doing}: ${res.error.message}`);
  return res.data;
}

async function insertGift(row: DonationInsert): Promise<Donation> {
  const gift = must(await createAdminClient().from("donations").insert(row).select().single(), "Saving a gift") as Donation;
  revalidatePath("/donations");
  return gift;
}

async function updateGift(id: string, changes: DonationUpdate): Promise<Donation> {
  const gift = must(await createAdminClient().from("donations").update(changes).eq("id", id).select().single(), `Updating gift ${id}`) as Donation;
  revalidatePath("/donations");
  return gift;
}

async function findGift(column: "id" | "stripe_invoice_id" | "stripe_payment_intent_id", value: string): Promise<Donation | null> {
  return must(await createAdminClient().from("donations").select("*").eq(column, value).limit(1).maybeSingle(), "Finding a gift") as Donation | null;
}

/** Saved before the donor goes to Stripe, so a lost checkout can still be traced. */
export const createPendingGift = (row: DonationInsert) => insertGift({ ...row, payment_status: "pending" });

// =============================================================================
// RECEIPTS
// =============================================================================

/**
 * Emails the receipt and records that it went. A receipt that didn't send stays
 * marked unsent, with the reason, so it shows up on the Donations page.
 */
export async function sendGiftReceipt(gift: Donation, opts: { again?: boolean } = {}): Promise<{ success: boolean; error?: string }> {
  if (gift.payment_status !== "succeeded") return { success: false, error: "Only a paid gift gets a receipt" };
  if (gift.acknowledgment_sent && !opts.again) return { success: true };
  if (!hasEmail(gift.donor_email)) return { success: false, error: "No email on file. Print the receipt and mail it." };

  const email = giftReceiptEmail(gift);
  const sent = await sendEmail({
    to: gift.donor_email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    replyTo: CONTACT_INFO.email,
    tags: [{ name: "kind", value: "donation-receipt" }],
    idempotencyKey: opts.again ? undefined : `gift-receipt/${gift.id}`,
  });
  const now = new Date().toISOString();
  await updateGift(
    gift.id,
    sent.success
      ? { acknowledgment_sent: true, acknowledgment_sent_at: now, tax_receipt_sent: true, tax_receipt_sent_at: now, receipt_error: null }
      : { receipt_error: sent.error ?? "The email didn't send" }
  );
  return sent;
}

/** Receipt to the donor, note to the inbox. A gift is already saved by now, so nothing here may fail it. */
async function welcomeGift(gift: Donation) {
  if (gift.acknowledgment_sent) return;
  try {
    const receipt = await sendGiftReceipt(gift);
    const name = donorName(gift);
    const amount = usd(Number(gift.amount));
    const monthly = gift.frequency === "monthly";
    // A failed receipt is tried again when Stripe repeats the event. Only tell the inbox once.
    if (gift.receipt_error) return;
    await alertStaff({
      tag: "donation",
      subject: `${gift.test_mode ? "[TEST] " : ""}Gift: ${amount}${monthly ? " monthly" : ""} from ${name}`,
      heading: `${amount} gift received`,
      summary: `${name} gave ${amount}${monthly ? " as a monthly gift" : ""}.`,
      rows: [
        ["Donor", name],
        ["Email", gift.donor_email],
        ["Amount", amount],
        ["Type", monthly ? "Monthly" : "One-time"],
        ["Designated to", fundLabel(gift.designation)],
        ["Anonymous", gift.is_anonymous ? "Yes, don't list their name" : ""],
        ["Receipt", receipt.success ? `Sent (${gift.tax_receipt_number})` : `Didn't send: ${receipt.error}. Send it from Donations.`],
      ],
      adminPath: "/donations",
      adminLabel: "Open Donations",
      replyTo: hasEmail(gift.donor_email) ? gift.donor_email : undefined,
      todo: "A personal note from TJ within a few days goes a long way.",
    });
  } catch (err) {
    console.error(`[Donations] Receipt or alert failed for ${gift.id}:`, err);
  }
}

// =============================================================================
// FROM STRIPE
// =============================================================================

const METHOD: Record<string, string> = { card: "card", link: "card", us_bank_account: "bank", ach_debit: "bank" };

/** The payment behind an invoice. Stripe keeps it in a list on the invoice. */
async function invoicePayment(invoiceId: string): Promise<string | null> {
  const invoice = await stripe.invoices.retrieve(invoiceId, { expand: ["payments"] });
  return idOf(invoice.payments?.data.find((p) => p.status === "paid")?.payment.payment_intent);
}

async function paymentMethodOf(paymentIntentId: string | null): Promise<string | null> {
  if (!paymentIntentId) return null;
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["payment_method"] });
  const type = typeof pi.payment_method === "object" ? pi.payment_method?.type : null;
  return type ? METHOD[type] ?? "other" : null;
}

/** A donor finished checkout and the money is in. */
export async function recordCheckoutGift(session: Stripe.Checkout.Session, paidAt: string): Promise<void> {
  const donationId = session.metadata?.donation_id;
  if (!donationId) return;
  // A bank payment can take days. Another event says when it lands.
  if (session.payment_status === "unpaid") {
    must(await createAdminClient().from("donations").update({ payment_status: "processing" }).eq("id", donationId).eq("payment_status", "pending").select("id"), "Marking a gift as processing");
    return;
  }

  const existing = await findGift("id", donationId);
  // Already recorded, or refunded since. Only the receipt may still be owed.
  if (existing && ["succeeded", "refunded"].includes(existing.payment_status)) {
    if (existing.payment_status === "succeeded") await welcomeGift(existing);
    return;
  }

  const invoiceId = idOf(session.invoice);
  const paymentIntentId = idOf(session.payment_intent) ?? (invoiceId ? await invoicePayment(invoiceId) : null);
  const who = session.customer_details;
  const name = splitName(who?.name);
  const email = who?.email ?? existing?.donor_email;
  if (!email) throw new Error(`Checkout ${session.id} has no donor email`);
  const monthly = session.mode === "subscription";

  const facts = {
    // What Stripe charged and who Stripe says paid, not what the form was told.
    amount: (session.amount_total ?? 0) / 100,
    donor_email: donorKey(email),
    donor_phone: who?.phone ?? existing?.donor_phone ?? null,
    address_line1: who?.address?.line1 ?? null,
    address_line2: who?.address?.line2 ?? null,
    city: who?.address?.city ?? null,
    state: who?.address?.state ?? null,
    zip_code: who?.address?.postal_code ?? null,
    country: who?.address?.country ?? null,
    payment_status: "succeeded",
    paid_at: paidAt,
    payment_method: await paymentMethodOf(paymentIntentId),
    stripe_payment_intent_id: paymentIntentId,
    stripe_subscription_id: idOf(session.subscription),
    stripe_customer_id: idOf(session.customer),
    stripe_invoice_id: invoiceId,
    subscription_status: monthly ? "active" : null,
    test_mode: !session.livemode,
  } satisfies DonationUpdate;
  // The name they typed on our page beats the one on the card.
  const typed = existing && existing.donor_first_name !== "Anonymous";
  const names = typed
    ? { donor_first_name: existing.donor_first_name, donor_last_name: existing.donor_last_name }
    : { donor_first_name: name?.first ?? "Friend", donor_last_name: name?.last ?? "" };

  const gift = existing
    ? await updateGift(donationId, { ...facts, ...names })
    : await insertGift({
        id: donationId, ...facts, ...names,
        frequency: monthly ? "monthly" : "one_time",
        designation: session.metadata?.designation || "general",
        source: "website",
      });
  await welcomeGift(gift);
}

/** Checkout closed without paying, or a bank payment bounced. */
export async function closeUnpaidGift(session: Stripe.Checkout.Session, status: "expired" | "failed") {
  const id = session.metadata?.donation_id;
  if (!id) return;
  must(await createAdminClient().from("donations").update({ payment_status: status }).eq("id", id).in("payment_status", ["pending", "processing"]).select("id"), "Closing an unpaid gift");
  revalidatePath("/donations");
}

/** The monthly plan behind an invoice, if that invoice is a gift. */
export function donationPlan(invoice: Stripe.Invoice): { subscriptionId: string; metadata: Stripe.Metadata } | null {
  const sub = invoice.parent?.subscription_details;
  const subscriptionId = idOf(sub?.subscription);
  return subscriptionId && sub?.metadata?.type === "donation" ? { subscriptionId, metadata: sub.metadata } : null;
}

/** Every month after the first. The first one comes in through checkout. */
export async function recordRenewal(invoice: Stripe.Invoice): Promise<void> {
  const plan = donationPlan(invoice);
  if (!plan || !invoice.id || !invoice.amount_paid || invoice.billing_reason === "subscription_create") return;

  const already = await findGift("stripe_invoice_id", invoice.id);
  if (already) return already.payment_status === "succeeded" ? welcomeGift(already) : undefined;

  const first = must(
    await createAdminClient().from("donations").select("*").eq("stripe_subscription_id", plan.subscriptionId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    "Finding a monthly donor"
  ) as Donation | null;
  const name = splitName(invoice.customer_name);
  const email = invoice.customer_email ?? first?.donor_email;
  if (!email) throw new Error(`Monthly gift ${invoice.id} has no donor email`);
  const address = invoice.customer_address;
  const paymentIntentId = await invoicePayment(invoice.id);

  const row: DonationInsert = {
    donor_first_name: first?.donor_first_name ?? name?.first ?? "Friend",
    donor_last_name: first?.donor_last_name ?? name?.last ?? "",
    donor_email: donorKey(email),
    donor_phone: first?.donor_phone ?? null,
    address_line1: address?.line1 ?? first?.address_line1 ?? null,
    address_line2: address?.line1 ? address.line2 : first?.address_line2 ?? null,
    city: address?.line1 ? address.city : first?.city ?? null,
    state: address?.line1 ? address.state : first?.state ?? null,
    zip_code: address?.line1 ? address.postal_code : first?.zip_code ?? null,
    country: address?.country ?? first?.country ?? null,
    is_corporate: first?.is_corporate ?? false,
    company_name: first?.company_name ?? null,
    is_anonymous: first?.is_anonymous ?? false,
    amount: invoice.amount_paid / 100,
    frequency: "monthly",
    designation: first?.designation ?? plan.metadata.fund ?? "general",
    campaign: first?.campaign ?? null,
    payment_status: "succeeded",
    paid_at: fromUnix(invoice.status_transitions?.paid_at),
    payment_method: await paymentMethodOf(paymentIntentId),
    stripe_payment_intent_id: paymentIntentId,
    stripe_subscription_id: plan.subscriptionId,
    stripe_customer_id: idOf(invoice.customer),
    stripe_invoice_id: invoice.id,
    subscription_status: "active",
    source: "recurring",
    test_mode: !invoice.livemode,
  };
  const { data, error } = await createAdminClient().from("donations").insert(row).select().single();
  // Two copies of the event at once: the other one saved it.
  if (error?.code === "23505") return;
  await welcomeGift(must({ data, error }, "Saving a monthly gift") as Donation);
}

/** Keeps the plan's state beside its gifts. Gifts already made stay exactly as they are. */
export async function setPlanStatus(subscription: Stripe.Subscription): Promise<void> {
  const status = subscription.status === "canceled" ? "canceled" : subscription.cancel_at_period_end || subscription.cancel_at ? "canceling" : subscription.status;
  must(await createAdminClient().from("donations").update({ subscription_status: status }).eq("stripe_subscription_id", subscription.id).select("id"), "Saving a monthly plan's state");
  revalidatePath("/donations");
}

/** A monthly card was declined. Stripe retries it; we tell the inbox. */
export async function monthlyGiftFailed(invoice: Stripe.Invoice): Promise<void> {
  const plan = donationPlan(invoice);
  if (!plan) return;
  must(await createAdminClient().from("donations").update({ subscription_status: "past_due" }).eq("stripe_subscription_id", plan.subscriptionId).select("id"), "Marking a plan past due");
  if ((invoice.attempt_count ?? 1) > 1) return;
  await alertStaff({
    tag: "donation-declined",
    subject: `Monthly gift declined: ${invoice.customer_name || invoice.customer_email || "a donor"}`,
    heading: "A monthly gift didn't go through",
    summary: "Their card was declined. Stripe will try again on its own.",
    rows: [
      ["Donor", invoice.customer_name ?? ""],
      ["Email", invoice.customer_email ?? ""],
      ["Amount", usd((invoice.amount_due ?? 0) / 100)],
    ],
    adminPath: "/donations",
    adminLabel: "Open Donations",
    replyTo: invoice.customer_email ?? undefined,
    todo: `If it fails again, send them ${CONTACT_INFO.website}/get-involved/donate/manage to update their card.`,
  });
}

/** Money went back to the donor. `refunded` is the total so far, so repeats are harmless. */
export async function recordRefund(paymentIntentId: string | null, refunded: number, why: "refund" | "dispute"): Promise<void> {
  if (!paymentIntentId) return;
  const gift = await findGift("stripe_payment_intent_id", paymentIntentId);
  if (!gift || Number(gift.refunded_amount) >= refunded) return;
  const updated = await updateGift(gift.id, {
    refunded_amount: refunded,
    refunded_at: new Date().toISOString(),
    payment_status: refunded >= Number(gift.amount) ? "refunded" : "succeeded",
  });
  await alertStaff({
    tag: "donation-refund",
    subject: `${gift.test_mode ? "[TEST] " : ""}Gift ${why === "dispute" ? "lost to a dispute" : "refunded"}: ${usd(refunded)}, ${donorName(gift)}`,
    heading: why === "dispute" ? "A disputed gift was returned" : "A gift was refunded",
    summary: `${usd(refunded)} of ${donorName(gift)}'s ${usd(Number(gift.amount))} gift went back to them. Totals and their year-end statement are updated.`,
    rows: [["Donor", donorName(gift)], ["Receipt number", gift.tax_receipt_number ?? ""], ["Gift after refund", usd(netCash(updated))]],
    adminPath: "/donations",
    adminLabel: "Open Donations",
    todo: "Their first receipt shows the full amount. Send an updated one from their donor page, or tell them not to use it.",
  });
}

/** A donor told their bank they don't recognize a gift. There's a deadline to answer. */
export async function giftDisputed(dispute: Stripe.Dispute): Promise<void> {
  const gift = await findGift("stripe_payment_intent_id", idOf(dispute.payment_intent) ?? "");
  if (!gift) return;
  await alertStaff({
    tag: "donation-dispute",
    subject: `Gift disputed: ${usd(dispute.amount / 100)}, ${donorName(gift)}`,
    heading: "A donor's bank is questioning a gift",
    summary: `${donorName(gift)}'s ${usd(dispute.amount / 100)} gift was disputed.`,
    rows: [["Donor", donorName(gift)], ["Email", gift.donor_email], ["Receipt number", gift.tax_receipt_number ?? ""]],
    adminPath: "/donations",
    adminLabel: "Open Donations",
    replyTo: hasEmail(gift.donor_email) ? gift.donor_email : undefined,
    todo: "Answer it in Stripe before the deadline shown there. Often a quick call to the donor settles it.",
  });
}
