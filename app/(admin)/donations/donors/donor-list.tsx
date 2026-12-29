"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { exportDonorList, exportGifts, sendAllStatements } from "@/lib/actions/donors";
import { usd } from "@/lib/gifts";
import { downloadCsv } from "../download-csv";

export interface DonorRow {
  id: string;
  name: string;
  contact: string;
  email: string;
  address: string;
  year: number;
  lifetime: number;
  gifts: number;
  lastGift: string;
  plan: { status: string; amount: number } | null;
  receiptsOwed: number;
  scheduleB: boolean;
  anonymous: boolean;
  gaveThisYear: boolean;
  statementSent: boolean;
}

const FILTERS: { id: string; label: string; test: (d: DonorRow) => boolean }[] = [
  { id: "all", label: "Everyone", test: () => true },
  { id: "year", label: "Gave this year", test: (d) => d.gaveThisYear },
  { id: "monthly", label: "Monthly", test: (d) => Boolean(d.plan && d.plan.status !== "canceled") },
  { id: "owed", label: "Receipt owed", test: (d) => d.receiptsOwed > 0 },
  { id: "address", label: "No address", test: (d) => !d.address },
  { id: "large", label: "$5,000 or more", test: (d) => d.scheduleB },
];

const PLAN: Record<string, string> = { active: "Active", past_due: "Card declined", canceling: "Ending soon", canceled: "Canceled", unpaid: "Unpaid" };
const pill = "inline-block rounded-full px-2 py-0.5 text-xs font-medium";

export function DonorList({ rows, year, years, yearOver }: { rows: DonorRow[]; year: number; years: number[]; yearOver: boolean }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const test = FILTERS.find((f) => f.id === filter)!.test;
    return rows.filter((d) => test(d) && (!q || `${d.name} ${d.contact} ${d.email} ${d.address}`.toLowerCase().includes(q)));
  }, [rows, search, filter]);
  const owed = rows.filter((d) => d.gaveThisYear && !d.statementSent);
  const toEmail = owed.filter((d) => d.email).length;

  const save = (name: string, run: () => Promise<{ success: true; csv: string } | { success: false; error: string }>) =>
    start(async () => {
      const res = await run().catch(() => null);
      if (res?.success) downloadCsv(name, res.csv);
      else setNote(res?.error ?? "The export didn't work. Please try again.");
    });

  const sendAll = () => {
    if (!confirm(`Email a ${year} giving statement to ${toEmail} donor${toEmail === 1 ? "" : "s"}? This can't be undone.`)) return;
    start(async () => {
      const res = await sendAllStatements(year).catch(() => null);
      if (!res?.success) return setNote(res?.error ?? "The statements didn't send. Please try again.");
      setNote(
        [
          `Sent ${res.sent}.`,
          res.failed.length ? `Didn't send: ${res.failed.join(", ")}.` : "",
          res.left ? `${res.left} still to go. Press send again.` : "",
          res.toMail ? `${res.toMail} have no email. Open them to print and mail.` : "",
        ].filter(Boolean).join(" ")
      );
      router.refresh();
    });
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/donations" className="inline-flex items-center gap-1 text-sm text-[var(--ff-muted)] hover:underline">
            <ArrowLeft className="h-4 w-4" /> Donations
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-[#0F1E45]">Donor list</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => router.push(`/donations/donors?year=${e.target.value}`)}
            className="h-9 rounded-lg border border-[#CBD2E3] bg-white ff-light px-3 text-sm text-[#0F1E45]"
          >
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
          <Button variant="outline" disabled={busy} onClick={() => save(`donors-${year}.csv`, () => exportDonorList(year))}>
            <Download className="mr-2 h-4 w-4" /> Donor list
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => save(`gifts-${year}.csv`, () => exportGifts(year))}>
            <Download className="mr-2 h-4 w-4" /> {year} gifts
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD2E3] bg-white ff-light p-4 text-sm text-[#0F1E45]">
        <p>
          <strong>{year} giving statements.</strong>{" "}
          {owed.length === 0
            ? rows.some((d) => d.gaveThisYear) ? "Everyone has theirs." : `No gifts in ${year}.`
            : yearOver
              ? `${owed.length} still to send.`
              : `Send these in January, once ${year} is over. ${owed.length} so far.`}
        </p>
        {yearOver && toEmail > 0 && (
          <Button size="sm" disabled={busy} onClick={sendAll}>
            <Mail className="mr-2 h-4 w-4" /> {busy ? "Working..." : `Email ${toEmail} statement${toEmail === 1 ? "" : "s"}`}
          </Button>
        )}
      </div>
      {note && <p role="status" className="text-sm font-medium text-[#0F1E45]">{note}</p>}

      <div className="rounded-xl border border-[#CBD2E3] bg-white ff-light">
        <div className="flex flex-wrap gap-2 border-b border-[#CBD2E3] p-4">
          <Input aria-label="Search donors" placeholder="Search name, email or address" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${filter === f.id ? "bg-[#F2A93B] text-[#0F1E45]" : "border border-[#CBD2E3] text-[#33406A]"}`}
            >
              {f.id === "year" ? `Gave in ${year}` : f.label}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F1E45]">
            <thead className="border-b border-[#CBD2E3] bg-[#F5F7FC] text-[#33406A]">
              <tr>
                {["Donor", "Address", String(year), "Lifetime", "Last gift", "Monthly", "To do"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((d) => (
                <tr key={d.id} className="border-b border-[#E3E8F3] align-top hover:bg-[#F5F7FC]">
                  <td className="px-4 py-3">
                    <Link href={`/donations/donors/${d.id}?year=${year}`} className="font-semibold hover:underline">{d.name}</Link>
                    {d.contact && <p className="text-xs text-[#5A6688]">{d.contact}</p>}
                    <p className="text-xs text-[#5A6688]">{d.email || "No email"}</p>
                    {d.anonymous && <span className={`${pill} mt-1 bg-[#E8EEFB] text-[#2B4C9B]`}>Keep name private</span>}
                  </td>
                  <td className="max-w-52 px-4 py-3 text-[#33406A]">{d.address || <span className="text-[#5A6688]">Missing</span>}</td>
                  <td className="px-4 py-3 font-semibold">{usd(d.year)}</td>
                  <td className="px-4 py-3">{usd(d.lifetime)}<p className="text-xs text-[#5A6688]">{d.gifts} gift{d.gifts === 1 ? "" : "s"}</p></td>
                  <td className="whitespace-nowrap px-4 py-3">{new Date(d.lastGift).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" })}</td>
                  <td className="px-4 py-3">{d.plan ? <>{usd(d.plan.amount)}<p className="text-xs text-[#5A6688]">{PLAN[d.plan.status] ?? d.plan.status}</p></> : ""}</td>
                  <td className="space-y-1 px-4 py-3">
                    {d.receiptsOwed > 0 && <span className={`${pill} bg-[#FEF4E2] text-[#7A4B05]`}>{d.receiptsOwed} receipt{d.receiptsOwed === 1 ? "" : "s"} owed</span>}
                    {!d.address && <span className={`${pill} bg-[#FEF4E2] text-[#7A4B05]`}>Get address</span>}
                    {d.scheduleB && <span className={`${pill} bg-[#E8EEFB] text-[#2B4C9B]`}>Tell your accountant</span>}
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-[#5A6688]">{rows.length ? "Nobody matches." : "No gifts yet."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="p-4 text-sm text-[#5A6688]">
          {shown.length} of {rows.length} donors. &ldquo;Tell your accountant&rdquo; marks anyone who gave $5,000 or more in {year}; the IRS may ask for them on Form 990.
        </p>
      </div>
    </>
  );
}
