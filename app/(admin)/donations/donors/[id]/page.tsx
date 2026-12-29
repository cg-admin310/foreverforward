import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDonorStaff, loadDonor, loadStatementsSent, statementFor, testMode } from "@/lib/donors";
import { fundLabel, longDate } from "@/lib/email/donations";
import { giftDate, giftYear, isInKind, methodLabel, usd } from "@/lib/gifts";
import { TestBanner } from "../../test-banner";
import { ContactForm } from "./contact-form";
import { ReceiptButtons, StatementButtons } from "./buttons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Donor" };

const card = "rounded-xl border border-[#CBD2E3] bg-white ff-light p-5";

export default async function DonorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ year?: string }> }) {
  await getDonorStaff();
  const { id } = await params;
  const donor = await loadDonor(id);
  if (!donor) notFound();
  const years = [...new Set(donor.gifts.map((g) => giftYear(giftDate(g))))].sort((a, b) => b - a);
  const asked = Number((await searchParams).year);
  const year = years.includes(asked) ? asked : years[0];
  const sentAt = (await loadStatementsSent(year)).get(donor.email);
  const c = donor.contact;
  const latest = donor.gifts[0];

  return (
    <div className="space-y-6 text-[#0F1E45]">
      {testMode() && <TestBanner />}
      <div>
        <Link href="/donations/donors" className="inline-flex items-center gap-1 text-sm text-[var(--ff-muted)] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Donor list
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{donor.company || donor.name}</h1>
        <p className="text-sm text-[var(--ff-muted)]">
          {donor.company ? `${donor.name} · ` : ""}{donor.hasEmail ? donor.email : "No email"}{donor.anonymous ? " · Keep their name private" : ""}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Lifetime", usd(donor.lifetime)],
          [String(year), usd(donor.byYear[year] ?? 0)],
          ["Giving since", longDate(donor.firstGift)],
          ["Monthly gift", donor.plan ? `${usd(donor.plan.amount)}, ${{ active: "active", past_due: "card declined", canceling: "ending soon", canceled: "canceled" }[donor.plan.status] ?? donor.plan.status}` : "None"],
        ].map(([label, value]) => (
          <div key={label} className={card}>
            <p className="text-xs text-[#5A6688]">{label}</p>
            <p className="mt-1 text-lg font-bold">{value}</p>
          </div>
        ))}
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Giving statement</h2>
          <div className="flex gap-2">
            {years.map((y) => (
              <Link key={y} href={`/donations/donors/${id}?year=${y}`} aria-current={y === year ? "page" : undefined}
                className={`rounded-lg px-3 py-1 text-sm font-medium ${y === year ? "bg-[#F2A93B]" : "border border-[#CBD2E3]"}`}>{y}</Link>
            ))}
          </div>
        </div>
        {statementFor(donor, year) ? (
          <StatementButtons id={donor.id} year={year} canEmail={donor.hasEmail} sentOn={sentAt ? longDate(sentAt) : ""} />
        ) : (
          <p className="mt-3 text-sm text-[#5A6688]">Nothing to state for {year}: every gift was refunded.</p>
        )}
      </section>

      <section className={card}>
        <h2 className="font-semibold">Gifts</h2>
        <ul className="mt-3 divide-y divide-[#E3E8F3]">
          {donor.gifts.map((g) => (
            <li key={g.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold">
                  {isInKind(g) ? g.in_kind_description : usd(Number(g.amount))}
                  {g.frequency === "monthly" ? " monthly" : ""}
                </p>
                <p className="text-[#5A6688]">
                  {[longDate(giftDate(g)), g.tax_receipt_number, fundLabel(g.designation), methodLabel(g.payment_method) + (g.check_number ? ` ${g.check_number}` : ""), isInKind(g) && Number(g.amount) ? `our estimate ${usd(Number(g.amount))}` : ""].filter(Boolean).join(" · ")}
                </p>
                {Number(g.refunded_amount) > 0 && <p className="font-medium text-[#A33A2A]">{usd(Number(g.refunded_amount))} refunded</p>}
                {Number(g.benefit_value) > 0 && <p className="text-[#5A6688]">They received {g.benefit_description} ({usd(Number(g.benefit_value))})</p>}
                {g.notes && <p className="text-[#33406A]">{g.notes}</p>}
              </div>
              {g.payment_status === "succeeded" && (
                <ReceiptButtons id={g.id} sentOn={g.acknowledgment_sent ? (g.acknowledgment_sent_at ? longDate(g.acknowledgment_sent_at) : "yes") : ""} error={g.receipt_error ?? ""} canEmail={donor.hasEmail} />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h2 className="font-semibold">Details</h2>
        <ContactForm
          id={donor.id}
          hasEmail={donor.hasEmail}
          start={{
            first_name: c?.first_name ?? latest.donor_first_name,
            last_name: c?.last_name ?? latest.donor_last_name,
            phone: donor.phone ?? "",
            address_line1: c?.address_line1 ?? latest.address_line1 ?? "",
            address_line2: c?.address_line1 ? c.address_line2 ?? "" : latest.address_line2 ?? "",
            city: c?.city ?? latest.city ?? "",
            state: c?.state ?? latest.state ?? "",
            zip_code: c?.zip_code ?? latest.zip_code ?? "",
            preferred_contact_method: c?.preferred_contact_method ?? "email",
            notes: c?.notes ?? "",
          }}
        />
      </section>
    </div>
  );
}
