// The receipt and the year-end statement. Both carry what the IRS asks a
// charity to put in writing (Publication 1771): our name, the date, the amount
// (or a description of goods, never their value), and whether the donor got
// anything back, with a good-faith estimate of its worth if they did.

import { CONTACT_INFO, DONATION_FUNDS } from "@/lib/constants";
import { emailUrl } from "@/lib/site";
import { renderEmail, type RenderedEmail } from "@/lib/email/layout";
import { addressText, donorName, giftDate, isInKind, methodLabel, netCash, usd } from "@/lib/gifts";
import type { Donation } from "@/types/database";

export const LEGAL_NAME = "Forever Forward Foundation";
export const WHO_WE_ARE = `${LEGAL_NAME} is a 501(c)(3) public charity, EIN ${CONTACT_INFO.ein}, ${CONTACT_INFO.address}.`;
const NOTHING_BACK = "No goods or services were provided in exchange for this gift.";

export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Los_Angeles" });

export const fundLabel = (id: string | null) => DONATION_FUNDS.find((f) => f.id === id)?.label ?? id ?? "";

/** What the donor got back, or that they got nothing. */
export function benefitLine(d: Donation): string {
  const worth = Number(d.benefit_value) || 0;
  if (!worth) return NOTHING_BACK;
  const line = `In return you received ${d.benefit_description || "goods or services"}, with a good-faith estimated value of ${usd(worth)}.`;
  if (isInKind(d)) return `${line} Your deduction is limited to the value of what you gave, less that amount.`;
  return `${line} Your deduction is limited to the amount you gave over that value: ${usd(Math.max(0, netCash(d) - worth))}.`;
}

export function receiptRows(d: Donation): [string, string][] {
  const refunded = Number(d.refunded_amount) || 0;
  const rows: [string, string][] = [
    ["Receipt number", d.tax_receipt_number ?? ""],
    ["Donor", donorName(d)],
    ["Address", addressText(d)],
    ["Date of gift", longDate(giftDate(d))],
  ];
  if (isInKind(d)) rows.push(["Gift", d.in_kind_description!]);
  else {
    rows.push(["Amount", usd(Number(d.amount))]);
    if (refunded) rows.push(["Refunded", usd(refunded)], ["Gift after refund", usd(netCash(d))]);
    rows.push(["Type", d.frequency === "monthly" ? "Monthly gift" : "One-time gift"]);
    const method = methodLabel(d.payment_method);
    if (method) rows.push(["Paid by", d.check_number ? `${method} ${d.check_number}` : method]);
  }
  rows.push(["Designated to", fundLabel(d.designation)]);
  return rows.filter(([, v]) => v);
}

/** The thank-you that goes out with every gift. It is also the official receipt. */
export function giftReceiptEmail(d: Donation): RenderedEmail {
  const monthly = d.frequency === "monthly";
  const goods = isInKind(d);
  const first = d.company_name ? d.company_name : d.donor_first_name.trim() || "friend";
  return renderEmail({
    subject: `${d.test_mode ? "[TEST] " : ""}Your receipt from Forever Forward${goods ? "" : `: ${usd(Number(d.amount))}`}`,
    preview: goods ? "Thank you. Here's your receipt." : `Your ${usd(Number(d.amount))} gift is in. Here's your receipt.`,
    eyebrow: monthly ? "Monthly gift" : "Your gift",
    heading: `Thank you, ${first}.`,
    blocks: [
      ...(d.test_mode ? [{ kind: "callout" as const, text: "This was a test. No money moved, and this is not a tax receipt." }] : []),
      {
        kind: "p",
        text: goods
          ? "Your gift goes straight into the work: fathers and families in Los Angeles learning tech skills, finding steady work, and moving forward together."
          : `Your ${monthly ? "monthly " : ""}gift of **${usd(Number(d.amount))}** goes straight into the work: fathers and families in Los Angeles learning tech skills, finding steady work, and moving forward together.`,
      },
      { kind: "details", title: "Official donation receipt", rows: receiptRows(d) },
      { kind: "callout", text: `${WHO_WE_ARE} ${benefitLine(d)}${goods ? " We don't put a value on donated goods; that's for you and your tax advisor to decide." : ""} Please keep this email for your tax records.` },
    ],
    button: { label: "See what your gift supports", href: emailUrl("/programs") },
    after: monthly
      ? [{ kind: "p", text: `This gift repeats every month until you stop it. You can change your card or cancel any time at ${emailUrl("/get-involved/donate/manage")}, or just reply to this email.` }]
      : [],
    reason: "You're getting this because you gave to Forever Forward.",
  });
}

export interface StatementData {
  year: number;
  name: string;
  address: string;
  gifts: Donation[];
  total: number;
  test: boolean;
}

export function statementGift(d: Donation): string {
  if (isInKind(d)) return d.in_kind_description!;
  const worth = Number(d.benefit_value) || 0;
  return `${usd(netCash(d))}${worth ? ` (received ${d.benefit_description || "goods or services"}, estimated value ${usd(worth)})` : ""}`;
}

export function statementNote(gifts: Donation[]): string {
  return gifts.some((d) => Number(d.benefit_value) > 0)
    ? "Where something is listed as received, your deduction is limited to the amount you gave over its estimated value. No goods or services were provided in exchange for any other gift listed."
    : "No goods or services were provided in exchange for any gift listed here.";
}

/** One email covering every gift in a year, for the donor's tax return. */
export function yearStatementEmail(s: StatementData): RenderedEmail {
  return renderEmail({
    subject: `${s.test ? "[TEST] " : ""}Your ${s.year} giving statement from Forever Forward`,
    preview: `Every gift you made in ${s.year}, in one place for your taxes.`,
    eyebrow: `Tax year ${s.year}`,
    heading: `Your ${s.year} giving statement`,
    blocks: [
      { kind: "p", text: `Thank you, ${s.name}. Here is every gift we received from you in ${s.year}, in one place for your taxes.` },
      {
        kind: "details",
        rows: [
          ["Donor", s.name] as [string, string],
          ["Address", s.address] as [string, string],
          ...s.gifts.map((d) => [longDate(giftDate(d)), statementGift(d)] as [string, string]),
          ["Total cash gifts", `**${usd(s.total)}**`] as [string, string],
        ].filter(([, v]) => v),
      },
      { kind: "callout", text: `${WHO_WE_ARE} ${statementNote(s.gifts)} Please keep this for your tax records.` },
      { kind: "p", text: "See something that doesn't look right? Reply to this email and we'll fix it." },
    ],
    reason: "You're getting this because you gave to Forever Forward.",
  });
}
