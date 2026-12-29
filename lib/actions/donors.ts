"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/resend";
import { sendGiftReceipt } from "@/lib/donation-records";
import { fundLabel, yearStatementEmail } from "@/lib/email/donations";
import { getDonorStaff, loadDonor, loadDonors, loadGifts, loadStatementsSent, SCHEDULE_B, statementFor, type Donor } from "@/lib/donors";
import { addressText, donorKey, giftDate, giftYear, hasEmail, isInKind, methodLabel, netCash, PAYMENT_METHODS, type PaymentMethod } from "@/lib/gifts";
import { CONTACT_INFO } from "@/lib/constants";
import type { Donation } from "@/types/database";

type Result<T = object> = ({ success: true } & T) | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });

const text = z.string().trim().max(500);
const optional = text.optional().transform((v) => v || null);

// =============================================================================
// GIFTS THAT DIDN'T COME THROUGH THE WEBSITE
// =============================================================================

const giftSchema = z
  .object({
    firstName: text.min(1, "Add the donor's first name"),
    lastName: text,
    company: optional,
    email: z.union([z.literal(""), z.string().trim().email("That email doesn't look right")]),
    phone: optional,
    addressLine1: optional,
    addressLine2: optional,
    city: optional,
    state: optional,
    zip: optional,
    method: z.enum(Object.keys(PAYMENT_METHODS) as [PaymentMethod, ...PaymentMethod[]]),
    checkNumber: optional,
    amount: z.number({ error: "Add an amount" }).min(0).max(99_999_999),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date you received it"),
    inKind: optional,
    fund: text,
    benefitValue: z.number().min(0).default(0),
    benefitDescription: optional,
    anonymous: z.boolean(),
    notes: z.string().trim().max(2000).optional().transform((v) => v || null),
    sendReceipt: z.boolean(),
  })
  .superRefine((g, ctx) => {
    if (g.method === "in_kind" && !g.inKind) ctx.addIssue({ code: "custom", message: "Describe what was given" });
    if (g.method !== "in_kind" && g.amount <= 0) ctx.addIssue({ code: "custom", message: "Add an amount" });
    if (g.method === "stock" && !g.inKind) ctx.addIssue({ code: "custom", message: "Describe the stock: company and number of shares" });
    if (g.benefitValue > 0 && !g.benefitDescription) ctx.addIssue({ code: "custom", message: "Say what the donor received" });
    if (new Date(`${g.date}T12:00:00-08:00`).getTime() > Date.now() + 86_400_000) ctx.addIssue({ code: "custom", message: "That date is in the future" });
  });
export type OfflineGift = z.input<typeof giftSchema>;

export async function recordOfflineGift(input: OfflineGift): Promise<Result<{ id: string; receipt: string }>> {
  const staff = await getDonorStaff();
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const g = parsed.data;
  const goods = g.method === "in_kind" || g.method === "stock";

  const { data, error } = await createAdminClient()
    .from("donations")
    .insert({
      donor_first_name: g.firstName,
      donor_last_name: g.lastName,
      company_name: g.company,
      is_corporate: Boolean(g.company),
      donor_email: g.email ? donorKey(g.email) : `donor-${randomUUID()}@noemail.invalid`,
      donor_phone: g.phone,
      address_line1: g.addressLine1,
      address_line2: g.addressLine2,
      city: g.city,
      state: g.state,
      zip_code: g.zip,
      amount: g.amount,
      frequency: "one_time",
      designation: g.fund,
      payment_method: g.method,
      check_number: g.method === "check" ? g.checkNumber : null,
      in_kind_description: goods ? g.inKind : null,
      benefit_value: g.benefitValue,
      benefit_description: g.benefitValue > 0 ? g.benefitDescription : null,
      is_anonymous: g.anonymous,
      notes: g.notes,
      source: "offline",
      payment_status: "succeeded",
      // Noon in Los Angeles, so the date never slips to the day before.
      paid_at: new Date(`${g.date}T12:00:00-08:00`).toISOString(),
      recorded_by: staff.id,
    })
    .select()
    .single();
  if (error || !data) {
    console.error("Recording an offline gift:", error);
    return fail("The gift didn't save. Please try again.");
  }
  let receipt = g.email ? "Receipt not sent." : "There's no email, so print the receipt and mail it.";
  if (g.sendReceipt && g.email) {
    const sent = await sendGiftReceipt(data as Donation);
    receipt = sent.success ? "Receipt sent." : `Receipt not sent: ${sent.error}`;
  }
  revalidatePath("/donations", "layout");
  return { success: true, id: data.id, receipt };
}

/** Sends it, even if one went out before. */
export async function resendGiftReceipt(giftId: string): Promise<Result> {
  await getDonorStaff();
  const { data } = await createAdminClient().from("donations").select("*").eq("id", giftId).maybeSingle();
  if (!data) return fail("That gift isn't here any more");
  const sent = await sendGiftReceipt(data as Donation, { again: true });
  revalidatePath("/donations", "layout");
  return sent.success ? { success: true } : fail(sent.error ?? "The email didn't send");
}

/** For a donor with no email: the printed receipt went in the mail. */
export async function markReceiptMailed(giftId: string): Promise<Result> {
  await getDonorStaff();
  const now = new Date().toISOString();
  const { error } = await createAdminClient()
    .from("donations")
    .update({ acknowledgment_sent: true, acknowledgment_sent_at: now, tax_receipt_sent: true, tax_receipt_sent_at: now, receipt_error: null })
    .eq("id", giftId)
    .eq("payment_status", "succeeded");
  revalidatePath("/donations", "layout");
  return error ? fail("That didn't save. Please try again.") : { success: true };
}

// =============================================================================
// DONOR DETAILS
// =============================================================================

const contactSchema = z.object({
  first_name: text.min(1, "Add a first name"),
  last_name: optional,
  phone: optional,
  address_line1: optional,
  address_line2: optional,
  city: optional,
  state: optional,
  zip_code: optional,
  preferred_contact_method: z.enum(["email", "phone", "mail"]),
  notes: z.string().trim().max(5000).optional().transform((v) => v || null),
});
export type DonorContactInput = z.input<typeof contactSchema> & { email?: string };

export async function saveDonorContact(id: string, input: DonorContactInput): Promise<Result> {
  await getDonorStaff();
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const donor = await loadDonor(id);
  if (!donor) return fail("That donor isn't here any more");
  const db = createAdminClient();

  let email = donor.email;
  const typed = input.email?.trim();
  if (typed && !donor.hasEmail) {
    if (!z.string().email().safeParse(typed).success) return fail("That email doesn't look right");
    email = donorKey(typed);
    // Their gifts join whatever is already under this email.
    const { error } = await db.from("donations").update({ donor_email: email }).eq("donor_email", donor.email);
    if (error) return fail("The email didn't save. Please try again.");
    await db.from("donor_profiles").delete().eq("email", donor.email);
  }

  const c = parsed.data;
  const { error } = await db.from("donor_profiles").upsert({ email, ...c }, { onConflict: "email" });
  if (error) {
    console.error("Saving a donor's details:", error);
    return fail("That didn't save. Please try again.");
  }
  // Gifts with no address use this one, so their receipts are complete.
  if (c.address_line1) {
    await db
      .from("donations")
      .update({ address_line1: c.address_line1, address_line2: c.address_line2, city: c.city, state: c.state, zip_code: c.zip_code })
      .eq("donor_email", email)
      .is("address_line1", null);
  }
  revalidatePath("/donations", "layout");
  return { success: true };
}

// =============================================================================
// YEAR-END STATEMENTS
// =============================================================================

async function sendStatement(donor: Donor, year: number, staffId: string, again: boolean): Promise<Result> {
  const statement = statementFor(donor, year);
  if (!statement) return fail(`No gifts in ${year}`);
  if (!donor.hasEmail) return fail("No email on file. Print the statement and mail it.");
  const mail = yearStatementEmail(statement);
  const sent = await sendEmail({
    to: donor.email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    replyTo: CONTACT_INFO.email,
    tags: [{ name: "kind", value: "giving-statement" }],
    idempotencyKey: again ? undefined : `giving-statement/${year}/${donor.id}`,
  });
  if (!sent.success) return fail(sent.error ?? "The email didn't send");
  const { error } = await createAdminClient()
    .from("donor_statements")
    .upsert(
      { donor_email: donor.email, year, total: statement.total, gift_count: statement.gifts.length, sent_at: new Date().toISOString(), sent_by: staffId },
      { onConflict: "donor_email,year" }
    );
  if (error) console.error("Recording a statement:", error);
  return { success: true };
}

export async function sendDonorStatement(id: string, year: number): Promise<Result> {
  const staff = await getDonorStaff();
  const donor = await loadDonor(id);
  if (!donor) return fail("That donor isn't here any more");
  const res = await sendStatement(donor, year, staff.id, true);
  revalidatePath("/donations", "layout");
  return res;
}

/** Everyone who gave that year and hasn't had one. Sends up to 40 at a time so it can't time out. */
export async function sendAllStatements(year: number): Promise<Result<{ sent: number; failed: string[]; left: number; toMail: number }>> {
  const staff = await getDonorStaff();
  if (!(year < giftYear(new Date().toISOString()))) return fail(`${year} isn't over yet. Statements go out in January.`);
  const [donors, done] = await Promise.all([loadDonors(), loadStatementsSent(year)]);
  const owed = donors.filter((d) => !done.has(d.email) && statementFor(d, year));
  const queue = owed.filter((d) => d.hasEmail);
  let sent = 0;
  const failed: string[] = [];
  for (const donor of queue.slice(0, 40)) {
    const res = await sendStatement(donor, year, staff.id, false);
    if (res.success) sent++;
    else failed.push(donor.name);
    // Resend takes two a second.
    await new Promise((r) => setTimeout(r, 550));
  }
  revalidatePath("/donations", "layout");
  return { success: true, sent, failed, left: Math.max(0, queue.length - 40), toMail: owed.length - queue.length };
}

// =============================================================================
// SPREADSHEETS
// =============================================================================

/** Quoted, and never read as a formula by a spreadsheet. */
const cell = (v: string | number | null | undefined) => {
  const s = String(v ?? "");
  return `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (rows: (string | number | null | undefined)[][]) => "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

export async function exportDonorList(year: number): Promise<Result<{ csv: string }>> {
  await getDonorStaff();
  const [donors, sent] = await Promise.all([loadDonors(), loadStatementsSent(year)]);
  const rows = donors.map((d) => {
    const c = d.contact?.address_line1 ? d.contact : d.gifts.find((g) => g.address_line1);
    const thisYear = d.byYear[year] ?? 0;
    return [
      d.name, d.company, d.hasEmail ? d.email : "", d.phone,
      c?.address_line1, c?.address_line2, c?.city, c?.state, c?.zip_code,
      thisYear, d.lifetime, d.giftCount, d.inKindCount, day(d.firstGift), day(d.lastGift),
      d.plan ? d.plan.amount : "", d.plan?.status ?? "", d.receiptsOwed,
      sent.has(d.email) ? day(sent.get(d.email)!) : "", thisYear >= SCHEDULE_B ? "Yes" : "",
      d.anonymous ? "Yes" : "", d.contact?.preferred_contact_method ?? "", d.contact?.notes ?? "",
    ];
  });
  return {
    success: true,
    csv: csv([
      ["Name", "Company", "Email", "Phone", "Address", "Address 2", "City", "State", "ZIP", `${year} cash gifts`, "Lifetime cash gifts", "Gifts", "Non-cash gifts", "First gift", "Last gift", "Monthly amount", "Monthly status", "Receipts owed", `${year} statement sent`, `$${SCHEDULE_B.toLocaleString()}+ in ${year}`, "Keep name private", "Best way to reach", "Notes"],
      ...rows,
    ]),
  };
}

export async function exportGifts(year: number | null): Promise<Result<{ csv: string }>> {
  await getDonorStaff();
  const gifts = (await loadGifts()).filter((g) => !year || giftYear(giftDate(g)) === year);
  if (!gifts.length) return fail("No gifts to export");
  return {
    success: true,
    csv: csv([
      ["Date", "Receipt number", "First name", "Last name", "Company", "Email", "Address", "Amount", "Refunded", "Net cash", "Non-cash gift", "Our estimate of non-cash value", "Donor received", "Value received", "Type", "Paid by", "Check number", "Fund", "Campaign", "Receipt sent", "Keep name private", "Test", "Stripe payment", "Gift ID"],
      ...gifts.map((g) => [
        day(giftDate(g)), g.tax_receipt_number, g.donor_first_name, g.donor_last_name, g.company_name, hasEmail(g.donor_email) ? g.donor_email : "", addressText(g),
        isInKind(g) ? "" : Number(g.amount), Number(g.refunded_amount), netCash(g), g.in_kind_description, isInKind(g) ? Number(g.amount) : "",
        g.benefit_description, Number(g.benefit_value) || "", g.frequency === "monthly" ? "Monthly" : "One-time", methodLabel(g.payment_method), g.check_number,
        fundLabel(g.designation), g.campaign, g.acknowledgment_sent_at ? day(g.acknowledgment_sent_at) : g.acknowledgment_sent ? "Yes" : "No",
        g.is_anonymous ? "Yes" : "", g.test_mode ? "Yes" : "", g.stripe_payment_intent_id, g.id,
      ]),
    ]),
  };
}
