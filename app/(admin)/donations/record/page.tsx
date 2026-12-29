import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getDonorStaff } from "@/lib/donors";
import { RecordForm } from "./record-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Record a gift" };

export default async function RecordGiftPage() {
  await getDonorStaff();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  return (
    <div className="max-w-3xl space-y-6 text-[#0F1E45]">
      <div>
        <Link href="/donations" className="inline-flex items-center gap-1 text-sm text-[var(--ff-muted)] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Donations
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Record a gift</h1>
        <p className="text-sm text-[var(--ff-muted)]">For checks, cash, wires, stock and donated goods. Gifts made on the website record themselves.</p>
      </div>
      <RecordForm today={today} />
    </div>
  );
}
