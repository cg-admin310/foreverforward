// What counts as a gift, and for how much. Every total, receipt and statement
// goes through here, so they always agree.

import type { Donation } from "@/types/database";

type GiftMoney = Pick<Donation, "amount" | "refunded_amount" | "in_kind_description">;

export const PAYMENT_METHODS = {
  card: "Card",
  bank: "Bank payment",
  check: "Check",
  cash: "Cash",
  wire: "Wire or transfer",
  daf: "Donor-advised fund",
  stock: "Stock",
  in_kind: "Goods (non-cash)",
  other: "Other",
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export const methodLabel = (m: string | null | undefined) => (m && PAYMENT_METHODS[m as PaymentMethod]) || "";

export const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

/** A non-cash gift. Its amount is only our own estimate. */
export const isInKind = (d: Pick<Donation, "in_kind_description">) => Boolean(d.in_kind_description);

/** Money we kept: after refunds, and nothing for goods. */
export const netCash = (d: GiftMoney) =>
  isInKind(d) ? 0 : Math.max(0, Math.round((Number(d.amount) - Number(d.refunded_amount || 0)) * 100) / 100);

export const giftDate = (d: Pick<Donation, "paid_at" | "created_at">) => d.paid_at || d.created_at;

/** The tax year a gift falls in, on Los Angeles time. */
export const giftYear = (iso: string) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric" }).format(new Date(iso)));

export const donorKey = (email: string) => email.trim().toLowerCase();

/** Donors with no email are kept under a made-up .invalid address, which nothing can be sent to. */
export const hasEmail = (email: string) => !/\.invalid$/i.test(email.trim()) && email !== NO_EMAIL_YET;

/** Holds the place until Stripe tells us the donor's email. */
export const NO_EMAIL_YET = "anonymous@forever4ward.org";

export const donorName = (d: Pick<Donation, "donor_first_name" | "donor_last_name" | "company_name">) =>
  d.company_name || `${d.donor_first_name} ${d.donor_last_name}`.trim();

export function addressText(d: Pick<Donation, "address_line1" | "address_line2" | "city" | "state" | "zip_code">): string {
  const last = [d.city, [d.state, d.zip_code].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return [d.address_line1, d.address_line2, last].filter(Boolean).join(", ");
}
