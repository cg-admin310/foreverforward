import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDonorStaff } from "@/lib/donors";
import { createAdminClient } from "@/lib/supabase/admin";
import { benefitLine, receiptRows, WHO_WE_ARE } from "@/lib/email/donations";
import { isInKind } from "@/lib/gifts";
import type { Donation } from "@/types/database";
import { Sheet } from "../../sheet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Donation receipt", robots: { index: false } };

export default async function PrintReceipt({ params }: { params: Promise<{ id: string }> }) {
  await getDonorStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await createAdminClient().from("donations").select("*").eq("id", id).eq("payment_status", "succeeded").maybeSingle();
  if (!data) notFound();
  const gift = data as Donation;
  return (
    <Sheet title="Official donation receipt" test={gift.test_mode}>
      <dl className="mt-6 grid grid-cols-[11rem_1fr] gap-y-2">
        {receiptRows(gift).map(([k, v]) => (
          <div key={k} className="contents"><dt className="text-[#5A6688]">{k}</dt><dd className="font-semibold">{v}</dd></div>
        ))}
      </dl>
      <p className="mt-7 leading-relaxed">{WHO_WE_ARE} {benefitLine(gift)}</p>
      {isInKind(gift) && <p className="mt-3 leading-relaxed">We don&apos;t put a value on donated goods. That&apos;s for you and your tax advisor to decide.</p>}
      <p className="mt-3 leading-relaxed">Please keep this for your tax records. Thank you for standing with Forever Forward.</p>
    </Sheet>
  );
}
