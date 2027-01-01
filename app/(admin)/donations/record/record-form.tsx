"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DONATION_FUNDS } from "@/lib/constants";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/gifts";
import { recordOfflineGift } from "@/lib/actions/donors";

const blank = {
  firstName: "", lastName: "", company: "", email: "", phone: "", addressLine1: "", addressLine2: "", city: "", state: "CA", zip: "",
  method: "check" as PaymentMethod, checkNumber: "", amount: "", date: "", inKind: "", fund: "general", gotSomething: false,
  benefitValue: "", benefitDescription: "", anonymous: false, notes: "", sendReceipt: true,
};
type Form = typeof blank;
const select = "mt-1 h-9 w-full rounded-lg border border-[#CBD2E3] bg-white ff-light px-3 text-sm";
const card = "rounded-xl border border-[#CBD2E3] bg-white ff-light p-5";

export function RecordForm({ today }: { today: string }) {
  const [form, setForm] = useState<Form>({ ...blank, date: today });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ id: string; receipt: string } | null>(null);
  const [busy, start] = useTransition();
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const goods = form.method === "in_kind";
  const field = (k: keyof Form, label: string, props: React.ComponentProps<"input"> = {}) => (
    <label className="text-sm font-medium">
      {label}
      <Input className="mt-1" value={form[k] as string} onChange={(e) => set(k, e.target.value as never)} {...props} />
    </label>
  );

  if (saved)
    return (
      <div className={card} role="status">
        <p className="text-lg font-semibold">Gift saved. {saved.receipt}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild><Link href={`/donations/donors/${saved.id}`}>Open donor</Link></Button>
          <Button asChild variant="outline"><a href={`/print/receipt/${saved.id}`} target="_blank" rel="noopener">Print receipt</a></Button>
          <Button variant="outline" onClick={() => { setForm({ ...blank, date: today }); setSaved(null); }}>Record another</Button>
        </div>
      </div>
    );

  return (
    <form method="post"
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const res = await recordOfflineGift({
            ...form,
            amount: Number(form.amount || 0),
            benefitValue: form.gotSomething ? Number(form.benefitValue || 0) : 0,
          }).catch(() => null);
          if (res?.success) setSaved(res);
          else setError(res?.error ?? "The gift didn't save. Please try again.");
        });
      }}
    >
      <section className={card}>
        <h2 className="font-semibold">The gift</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            How it came
            <select className={select} value={form.method} onChange={(e) => set("method", e.target.value as PaymentMethod)}>
              {Object.entries(PAYMENT_METHODS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          {field("date", "Date received", { type: "date", max: today, required: true })}
          {field("amount", goods ? "What you think it's worth, for our books only" : "Amount", { type: "number", min: goods ? 0 : 0.01, step: "0.01", required: !goods })}
          {form.method === "check" && field("checkNumber", "Check number")}
          <label className="text-sm font-medium">
            Where it goes
            <select className={select} value={form.fund} onChange={(e) => set("fund", e.target.value)}>
              {DONATION_FUNDS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
        </div>
        {(goods || form.method === "stock") && (
          <label className="mt-4 block text-sm font-medium">
            {goods ? "What was given" : "Which stock, and how many shares"}
            <Textarea className="mt-1" value={form.inKind} onChange={(e) => set("inKind", e.target.value)} required placeholder={goods ? "3 used Dell laptops, working" : "25 shares of Example Corp"} />
            <span className="mt-1 block font-normal text-[#5A6688]">This goes on the receipt. The dollar value doesn&apos;t: the donor sets that with their tax advisor.</span>
          </label>
        )}
        <label className="mt-4 flex items-start gap-2 text-sm font-medium">
          <input type="checkbox" className="mt-1" checked={form.gotSomething} onChange={(e) => set("gotSomething", e.target.checked)} />
          They got something in return, like dinner, tickets or merchandise
        </label>
        {form.gotSomething && (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {field("benefitDescription", "What they got", { required: true })}
            {field("benefitValue", "What it would cost to buy", { type: "number", min: 0.01, step: "0.01", required: true })}
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="font-semibold">The donor</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {field("firstName", "First name", { required: true })}
          {field("lastName", "Last name")}
          {field("company", "Company, if it's a company gift")}
          {field("email", "Email", { type: "email" })}
          {field("phone", "Phone")}
          {field("addressLine1", "Address")}
          {field("addressLine2", "Apartment or suite")}
          {field("city", "City")}
          {field("state", "State")}
          {field("zip", "ZIP code")}
        </div>
        <label className="mt-4 flex items-start gap-2 text-sm font-medium">
          <input type="checkbox" className="mt-1" checked={form.anonymous} onChange={(e) => set("anonymous", e.target.checked)} />
          Keep their name private
        </label>
        <label className="mt-4 block text-sm font-medium">
          Notes, for staff only
          <Textarea className="mt-1" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </label>
      </section>

      <label className="flex items-start gap-2 text-sm font-medium">
        <input type="checkbox" className="mt-1" checked={form.sendReceipt && Boolean(form.email)} disabled={!form.email} onChange={(e) => set("sendReceipt", e.target.checked)} />
        {form.email ? "Email the receipt now" : "No email, so print the receipt after saving"}
      </label>
      {error && <p role="alert" className="text-sm font-medium text-[#A33A2A]">{error}</p>}
      <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving..." : "Save gift"}</Button>
    </form>
  );
}
