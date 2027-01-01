"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { offerProducts } from "@/lib/actions/lula-offers";
import { CONDITIONS, KINDS, MAX_OFFER_ITEMS, OFFER_HOW, type Kind, type OfferHow } from "@/lib/lula/rewards";

const label = "block text-sm font-semibold text-[#0F1E45]";
const field = "mt-1.5 w-full rounded-xl border border-[#CBD2E3] bg-white ff-light px-4 py-3 font-normal text-[#0F1E45] placeholder:text-[#6B7590] focus:border-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[#F2A93B]/40";
const soft = "font-normal text-[var(--ff-muted)]";
interface Row {
  key: number;
  title: string;
  kind: Kind;
  qty: string;
  sizes: string;
  condition: keyof typeof CONDITIONS;
  value: string;
}
const blank = (key: number): Row => ({ key, title: "", kind: "other", qty: "", sizes: "", condition: "new", value: "" });
const SIZED: Kind[] = ["shoes", "clothes"];

export function GiveProductsForm({ test }: { test: boolean }) {
  const [who, setWho] = useState({ org: "", contact: "", email: "", phone: "", website: "", ready: "", note: "", company_fax: "" });
  const [rows, setRows] = useState([blank(0)]);
  const [next, setNext] = useState(1);
  const [how, setHow] = useState<OfferHow>("ship");
  const [show, setShow] = useState(true);
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof who) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setWho({ ...who, [k]: e.target.value });
  const row = (key: number, x: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...x } : r)));
  const count = rows.reduce((n, r) => n + (Number(r.qty) || 0), 0);

  if (state === "sent")
    return (
      <div role="status" className="self-start rounded-3xl border border-[#F2A93B]/40 bg-white p-8 sm:p-12">
        <CheckCircle2 className="h-12 w-12 text-[#0F1E45]" aria-hidden />
        <h3 className="mt-4 text-3xl font-semibold text-[#0F1E45]">Thank you, {who.org}.</h3>
        <p className="mt-3 max-w-md text-lg leading-relaxed text-[var(--ff-muted)]">
          We have you down for {count.toLocaleString("en-US")} {count === 1 ? "thing" : "things"} kids can earn. Someone from Forever Forward will write to {who.email}. Hold on to everything until then.
        </p>
        {test && (
          <Link href="/lula/test#gifts" className="mt-6 inline-block font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
            Test mode: answer it from the staff desk
          </Link>
        )}
      </div>
    );
  return (
    <form method="post"
      className="space-y-9 rounded-3xl bg-white p-6 shadow-sm sm:p-9"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError(null);
        const r = await offerProducts({ ...who, how, show_name: show, agree, items: rows.map((x) => ({ title: x.title, kind: x.kind, qty: Number(x.qty) || 0, sizes: x.sizes, condition: x.condition, value_cents: Math.round((Number(x.value) || 0) * 100) })) }).catch(() => ({ success: false as const, error: "That didn't go through, and nothing was sent. Check your connection and try again." }));
        if (r.success) return setState("sent");
        setState("idle");
        setError(r.error);
      }}
    >
      <fieldset>
        <legend className="text-xl font-semibold text-[#0F1E45]">The products</legend>
        <div className="mt-4 space-y-4">
          {rows.map((r, i) => (
            <div key={r.key} className="relative rounded-2xl bg-[#F5F7FC] p-4 sm:p-5">
              {rows.length > 1 && (
                <button type="button" aria-label={`Remove product ${i + 1}`} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-lg text-[#0F1E45] hover:bg-white">
                  <X className="h-5 w-5" aria-hidden />
                </button>
              )}
              <div className="grid gap-4 sm:grid-cols-6">
                <label className={cn(label, "sm:col-span-4", rows.length > 1 && "pr-10 sm:pr-0")}>
                  What it is
                  <input required maxLength={80} value={r.title} onChange={(e) => row(r.key, { title: e.target.value })} className={field} />
                </label>
                <label className={cn(label, "sm:col-span-2", rows.length > 1 && "sm:pr-10")}>
                  How many
                  <input required type="number" min={1} max={100000} inputMode="numeric" value={r.qty} onChange={(e) => row(r.key, { qty: e.target.value })} className={field} />
                </label>
                <label className={cn(label, "sm:col-span-2")}>
                  Kind
                  <select value={r.kind} onChange={(e) => row(r.key, { kind: e.target.value as Kind })} className={field}>
                    {Object.entries(KINDS).map(([k, n]) => (
                      <option key={k} value={k}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={cn(label, "sm:col-span-2")}>
                  Condition
                  <select value={r.condition} onChange={(e) => row(r.key, { condition: e.target.value as Row["condition"] })} className={field}>
                    {Object.entries(CONDITIONS).map(([k, n]) => (
                      <option key={k} value={k}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={cn(label, "sm:col-span-2")}>
                  Worth, each <span className={soft}>(optional)</span>
                  <input type="number" min={0} max={100000} step="0.01" inputMode="decimal" placeholder="$" value={r.value} onChange={(e) => row(r.key, { value: e.target.value })} className={field} />
                </label>
                <label className={cn(label, "sm:col-span-6")}>
                  {SIZED.includes(r.kind) ? "Sizes" : "Sizes, colors or an end date"} <span className={soft}>(optional)</span>
                  <input maxLength={200} value={r.sizes} onChange={(e) => row(r.key, { sizes: e.target.value })} className={field} />
                </label>
              </div>
            </div>
          ))}
        </div>
        {rows.length < MAX_OFFER_ITEMS && (
          <button
            type="button"
            onClick={() => {
              setRows([...rows, blank(next)]);
              setNext(next + 1);
            }}
            className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
          >
            <Plus className="h-5 w-5" aria-hidden /> Add another product
          </button>
        )}
      </fieldset>

      <fieldset>
        <legend className="text-xl font-semibold text-[#0F1E45]">Getting it here</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(Object.entries(OFFER_HOW) as [OfferHow, string][]).map(([k, n]) => (
            <label key={k} className={cn("flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 font-semibold text-[#0F1E45]", how === k ? "border-[#0F1E45] bg-[#FEF8EC]" : "border-[#CBD2E3]")}>
              <input type="radio" name="how" checked={how === k} onChange={() => setHow(k)} className="h-5 w-5 accent-[#0F1E45]" /> {n}
            </label>
          ))}
        </div>
        <label className={cn(label, "mt-4")}>
          When it&apos;s ready <span className={soft}>(optional)</span>
          <input maxLength={80} value={who.ready} onChange={set("ready")} className={field} />
        </label>
      </fieldset>

      <fieldset>
        <legend className="text-xl font-semibold text-[#0F1E45]">About you</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Company or organization
            <input required maxLength={120} autoComplete="organization" value={who.org} onChange={set("org")} className={field} />
          </label>
          <label className={label}>
            Your name
            <input required maxLength={120} autoComplete="name" value={who.contact} onChange={set("contact")} className={field} />
          </label>
          <label className={label}>
            Email
            <input required type="email" maxLength={200} autoComplete="email" value={who.email} onChange={set("email")} className={field} />
          </label>
          <label className={label}>
            Phone <span className={soft}>(optional)</span>
            <input type="tel" maxLength={40} autoComplete="tel" value={who.phone} onChange={set("phone")} className={field} />
          </label>
          <label className={cn(label, "sm:col-span-2")}>
            Website <span className={soft}>(optional)</span>
            <input maxLength={200} autoComplete="url" value={who.website} onChange={set("website")} className={field} />
          </label>
          <label className={cn(label, "sm:col-span-2")}>
            Anything we should know <span className={soft}>(optional)</span>
            <textarea rows={3} maxLength={1000} value={who.note} onChange={set("note")} className={field} />
          </label>
        </div>
        <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={who.company_fax} onChange={set("company_fax")} />
      </fieldset>

      <div className="space-y-3">
        <label className="flex items-start gap-3 leading-relaxed text-[#0F1E45]">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#0F1E45]" /> Kids can see our name on what we gave
        </label>
        <label className="flex items-start gap-3 leading-relaxed text-[#0F1E45]">
          <input required type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#0F1E45]" /> These are ours to give, they&apos;re safe for kids, and nothing has been recalled
        </label>
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] px-4 py-3 font-medium text-[#B42318]">
          {error}
        </p>
      )}
      <button type="submit" disabled={state === "busy"} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-8 py-4 text-lg font-semibold text-[#0F1E45] disabled:opacity-60 sm:w-auto">
        {state === "busy" && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
        {state === "busy" ? "Sending…" : "Offer these"}
      </button>
    </form>
  );
}
