import type { Metadata } from "next";
import { getDonorStaff, loadDonors, loadStatementsSent, SCHEDULE_B, statementFor, testMode } from "@/lib/donors";
import { giftYear } from "@/lib/gifts";
import { TestBanner } from "../test-banner";
import { DonorList, type DonorRow } from "./donor-list";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Donor list" };

export default async function DonorsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  await getDonorStaff();
  const thisYear = giftYear(new Date().toISOString());
  const donors = await loadDonors();
  const years = [...new Set([thisYear, ...donors.flatMap((d) => Object.keys(d.byYear).map(Number))])].sort((a, b) => b - a);
  const asked = Number((await searchParams).year);
  const year = years.includes(asked) ? asked : thisYear;
  const sent = await loadStatementsSent(year);

  const rows: DonorRow[] = donors.map((d) => ({
    id: d.id,
    name: d.company || d.name,
    contact: d.company ? d.name : "",
    email: d.hasEmail ? d.email : "",
    address: d.address,
    year: d.byYear[year] ?? 0,
    lifetime: d.lifetime,
    gifts: d.giftCount,
    lastGift: d.lastGift,
    plan: d.plan ? { status: d.plan.status, amount: d.plan.amount } : null,
    receiptsOwed: d.receiptsOwed,
    scheduleB: (d.byYear[year] ?? 0) >= SCHEDULE_B,
    anonymous: d.anonymous,
    gaveThisYear: Boolean(statementFor(d, year)),
    statementSent: sent.has(d.email),
  }));

  return (
    <div className="space-y-6">
      {testMode() && <TestBanner />}
      <DonorList key={year} rows={rows} year={year} years={years} yearOver={year < thisYear} />
    </div>
  );
}
