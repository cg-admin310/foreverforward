import "server-only";
// The donor list, added up from the gifts themselves every time, so it can't
// drift from what was actually received.

import { redirect } from "next/navigation";
import { getStaffUser, type StaffUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { addressText, donorKey, donorName, giftDate, giftYear, hasEmail, isInKind, netCash } from "@/lib/gifts";
import type { StatementData } from "@/lib/email/donations";
import type { Donation, DonorProfile } from "@/types/database";

/** Donor names, addresses and amounts are for super admins only. */
export async function getDonorStaff(): Promise<StaffUser> {
  const staff = await getStaffUser();
  if (staff.role !== "super_admin") redirect("/dashboard");
  return staff;
}

/** With test keys the pages show test gifts, with a banner. With live keys they never do. */
export const testMode = () => process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ?? false;

/** The IRS asks bigger charities to list who gave this much in a year (Form 990, Schedule B). */
export const SCHEDULE_B = 5000;

const PAGE = 1000;

/** Every gift that was paid, newest first, including ones refunded since. */
export async function loadGifts(opts: { email?: string; test?: boolean } = {}): Promise<Donation[]> {
  const db = createAdminClient();
  const all: Donation[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = db.from("donations").select("*").in("payment_status", ["succeeded", "refunded"])
      .order("paid_at", { ascending: false }).order("id").range(from, from + PAGE - 1);
    if (!(opts.test ?? testMode())) q = q.eq("test_mode", false);
    if (opts.email) q = q.ilike("donor_email", opts.email.replace(/[\\%_]/g, "\\$&"));
    const { data, error } = await q;
    if (error) throw new Error(`Loading gifts: ${error.message}`);
    all.push(...((data ?? []) as Donation[]));
    if (!data || data.length < PAGE) return all;
  }
}

async function loadContacts(): Promise<Map<string, DonorProfile>> {
  const db = createAdminClient();
  const map = new Map<string, DonorProfile>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from("donor_profiles").select("*").order("email").range(from, from + PAGE - 1);
    if (error) throw new Error(`Loading donor contacts: ${error.message}`);
    for (const p of (data ?? []) as DonorProfile[]) map.set(donorKey(p.email), p);
    if (!data || data.length < PAGE) return map;
  }
}

export interface Donor {
  /** Their first gift's id. Stands in for the donor in links, so no email is ever in a URL. */
  id: string;
  email: string;
  hasEmail: boolean;
  name: string;
  company: string | null;
  phone: string | null;
  address: string;
  contact: DonorProfile | null;
  lifetime: number;
  byYear: Record<number, number>;
  giftCount: number;
  inKindCount: number;
  firstGift: string;
  lastGift: string;
  lastAmount: number;
  /** null when they have no monthly gift */
  plan: { status: string; amount: number; since: string } | null;
  receiptsOwed: number;
  anonymous: boolean;
  gifts: Donation[];
}

const planLive = (s: string | null | undefined) => s === "active" || s === "past_due" || s === "trialing" || s === "canceling";

function toDonor(gifts: Donation[], contact: DonorProfile | null): Donor {
  const newest = gifts[0];
  const oldest = gifts[gifts.length - 1];
  const byYear: Record<number, number> = {};
  for (const g of gifts) {
    const y = giftYear(giftDate(g));
    byYear[y] = Math.round(((byYear[y] ?? 0) + netCash(g)) * 100) / 100;
  }
  const monthly = gifts.filter((g) => g.stripe_subscription_id);
  const live = monthly.find((g) => planLive(g.subscription_status)) ?? monthly[0];
  const kept = gifts.filter((g) => g.payment_status === "succeeded");
  const contactName = contact ? `${contact.first_name ?? ""} ${contact.last_name ?? ""}`.trim() : "";
  const contactAddress = contact?.address_line1 ? addressText(contact) : "";
  return {
    id: oldest.id,
    email: donorKey(newest.donor_email),
    hasEmail: hasEmail(newest.donor_email),
    name: contactName || `${newest.donor_first_name} ${newest.donor_last_name}`.trim(),
    company: newest.company_name,
    phone: contact?.phone ?? newest.donor_phone,
    address: contactAddress || addressText(gifts.find((g) => g.address_line1) ?? newest),
    contact,
    lifetime: Math.round(Object.values(byYear).reduce((a, b) => a + b, 0) * 100) / 100,
    byYear,
    giftCount: kept.length,
    inKindCount: kept.filter(isInKind).length,
    firstGift: giftDate(oldest),
    lastGift: giftDate(newest),
    lastAmount: Number(newest.amount),
    plan: live
      ? { status: live.subscription_status ?? "active", amount: Number(live.amount), since: giftDate(monthly.filter((g) => g.stripe_subscription_id === live.stripe_subscription_id).at(-1)!) }
      : null,
    receiptsOwed: kept.filter((g) => !g.acknowledgment_sent).length,
    anonymous: gifts.some((g) => g.is_anonymous),
    gifts,
  };
}

function group(gifts: Donation[], contacts: Map<string, DonorProfile>): Donor[] {
  const byEmail = new Map<string, Donation[]>();
  for (const g of gifts) {
    const key = donorKey(g.donor_email);
    const list = byEmail.get(key);
    if (list) list.push(g);
    else byEmail.set(key, [g]);
  }
  return [...byEmail].map(([email, list]) => toDonor(list, contacts.get(email) ?? null)).sort((a, b) => b.lifetime - a.lifetime);
}

export async function loadDonors(): Promise<Donor[]> {
  const [gifts, contacts] = await Promise.all([loadGifts(), loadContacts()]);
  return group(gifts, contacts);
}

/** `id` is any one of the donor's gifts. */
export async function loadDonor(id: string): Promise<Donor | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = createAdminClient();
  const { data } = await db.from("donations").select("donor_email").eq("id", id).maybeSingle();
  if (!data) return null;
  const email = donorKey(data.donor_email);
  const [gifts, { data: contact }] = await Promise.all([loadGifts({ email }), db.from("donor_profiles").select("*").eq("email", email).maybeSingle()]);
  return gifts.length ? toDonor(gifts, (contact as DonorProfile) ?? null) : null;
}

export async function loadStatementsSent(year: number): Promise<Map<string, string>> {
  const { data, error } = await createAdminClient().from("donor_statements").select("donor_email, sent_at").eq("year", year);
  if (error) throw new Error(`Loading statements: ${error.message}`);
  return new Map((data ?? []).map((s) => [s.donor_email, s.sent_at]));
}

/** Everything a donor gave in a year, oldest first. Null when there's nothing to state. */
export function statementFor(donor: Donor, year: number): StatementData | null {
  const gifts = donor.gifts
    .filter((g) => giftYear(giftDate(g)) === year && g.payment_status === "succeeded" && (isInKind(g) || netCash(g) > 0))
    .reverse();
  if (!gifts.length) return null;
  return {
    year,
    name: donor.company || donor.name || donorName(gifts[0]),
    address: donor.address,
    gifts,
    total: donor.byYear[year] ?? 0,
    test: gifts.some((g) => g.test_mode),
  };
}
