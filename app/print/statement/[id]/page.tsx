import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDonorStaff, loadDonor, statementFor } from "@/lib/donors";
import { fundLabel, longDate, statementGift, statementNote, WHO_WE_ARE } from "@/lib/email/donations";
import { giftDate, usd } from "@/lib/gifts";
import { Sheet } from "../../sheet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Giving statement", robots: { index: false } };

export default async function PrintStatement({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ year?: string }> }) {
  await getDonorStaff();
  const donor = await loadDonor((await params).id);
  const s = donor && statementFor(donor, Number((await searchParams).year));
  if (!s) notFound();
  return (
    <Sheet title={`${s.year} giving statement`} test={s.test}>
      <p className="mt-6 font-semibold">{s.name}</p>
      {s.address && <p>{s.address}</p>}
      <table className="mt-6 w-full text-left">
        <thead><tr className="border-b border-[#CBD2E3] text-sm text-[#5A6688]"><th className="py-2">Date</th><th>Receipt</th><th>Fund</th><th className="text-right">Gift</th></tr></thead>
        <tbody>
          {s.gifts.map((g) => (
            <tr key={g.id} className="break-inside-avoid border-b border-[#E3E8F3] align-top">
              <td className="whitespace-nowrap py-2 pr-4">{longDate(giftDate(g))}</td>
              <td className="py-2 pr-4">{g.tax_receipt_number}</td>
              <td className="py-2 pr-4">{fundLabel(g.designation)}</td>
              <td className="py-2 text-right">{statementGift(g)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr className="font-bold"><td className="py-3" colSpan={3}>Total cash gifts</td><td className="text-right">{usd(s.total)}</td></tr></tfoot>
      </table>
      <p className="mt-6 leading-relaxed">{WHO_WE_ARE} {statementNote(s.gifts)}</p>
      <p className="mt-3 leading-relaxed">Please keep this for your tax records. Thank you for standing with Forever Forward.</p>
    </Sheet>
  );
}
