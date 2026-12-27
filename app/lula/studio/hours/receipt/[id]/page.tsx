import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/lula/teach/print-button";
import { TAX_LINES } from "@/lib/email/lula-tutoring";
import { tutorMe } from "@/lib/lula/tutoring";
import { dayText, money, monthText } from "@/lib/lula/tutoring-shared";

export const metadata: Metadata = { title: "Gift receipt", robots: { index: false } };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = /^[0-9a-f-]{36}$/i.test(id) ? await tutorMe() : null;
  if (!me) notFound();
  const { data: r } = await me.db.from("lula_pay").select("number, tutor_name, month, cents, settled_at").eq("id", id).eq("tutor_id", me.id).eq("choice", "give").not("settled_at", "is", null).maybeSingle();
  if (!r) notFound();
  return (
    <article className="max-w-2xl rounded-2xl bg-white p-7 text-[#0F1E45] sm:p-10 print:p-0">
      <p className="font-bold">Forever Forward Foundation</p>
      <h1 className="mt-4 text-3xl font-extrabold">Gift receipt L-{r.number}</h1>
      <dl className="mt-6 grid grid-cols-[9rem_1fr] gap-y-3 text-lg">
        <dt>From</dt>
        <dd className="font-bold">{r.tutor_name}</dd>
        <dt>Gift</dt>
        <dd className="font-bold">{money(r.cents)}</dd>
        <dt>Date</dt>
        <dd className="font-bold">{dayText(r.settled_at)}</dd>
        <dt>Pay earned for</dt>
        <dd className="font-bold">Tutoring in {monthText(r.month)}</dd>
      </dl>
      <div className="mt-7 space-y-3 leading-relaxed">
        {TAX_LINES.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
      <PrintButton />
    </article>
  );
}
