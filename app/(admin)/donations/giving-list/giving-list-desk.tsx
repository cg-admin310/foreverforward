"use client";

import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newGivingLink, saveGivingAmounts, type GivingLine } from "@/lib/actions/giving-list";
import { SPONSOR_GROUPS, SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { amountLabel } from "@/lib/proposals/packet-copy";
import type { PacketAmounts } from "@/lib/proposals/types";

const card = "rounded-xl border border-[#CBD2E3] bg-white ff-light p-5";
const select = "h-9 w-full rounded-lg border border-[#CBD2E3] bg-white ff-light px-2 text-sm";
const UNITS: { id: GivingLine["unit"]; label: string }[] = [
  { id: "", label: "(nothing after it)" },
  { id: "each", label: "each" },
  { id: "child", label: "a child" },
  { id: "year", label: "a year" },
];

const lineOf = (a: PacketAmounts[string] | undefined): GivingLine =>
  !a ? { show: "none", amount: null, unit: "", note: "" } : { show: a.amount == null ? "talk" : "amount", amount: a.amount, unit: a.unit ?? "", note: a.note ?? "" };

export function GivingListDesk({ url: firstUrl, amounts }: { url: string; amounts: PacketAmounts }) {
  const [url, setUrl] = useState(firstUrl);
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const [linkNote, setLinkNote] = useState("");
  const [lines, setLines] = useState<Record<string, GivingLine>>(() => Object.fromEntries(SPONSOR_OPTIONS.map((o) => [o.id, lineOf(amounts[o.id])])));
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const set = (id: string, patch: Partial<GivingLine>) => {
    setSaved("");
    setLines((l) => ({ ...l, [id]: { ...l[id], ...patch } }));
  };
  const withNumber = Object.values(lines).filter((l) => l.show === "amount" && l.amount != null).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setLinkNote("Couldn't copy. Select the link and copy it by hand.");
    }
  };

  return (
    <>
      <section className={card} aria-labelledby="gl-link">
        <h2 id="gl-link" className="text-lg font-semibold">The link to send</h2>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">Anyone with this link can open the list, and they can pass it on. Nobody can find it without the link.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Input readOnly value={url} aria-label="Giving list link" onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 basis-72 font-mono text-xs" />
          <Button type="button" onClick={copy}>
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button asChild variant="outline">
            <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center">
              <ExternalLink className="mr-2 h-4 w-4" />
              Open it
            </a>
          </Button>
        </div>
        <div className="mt-5 border-t border-[#CBD2E3] pt-4">
          <p className="text-sm font-medium">Link gone somewhere it shouldn&apos;t?</p>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">Make a new one. Every link you sent before stops working, so you would send the new one again.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {sure ? (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy}
                  onClick={() =>
                    start(async () => {
                      const r = await newGivingLink();
                      setSure(false);
                      if (r.success) {
                        setUrl(r.url);
                        setLinkNote("New link made. The old ones are off.");
                      } else setLinkNote(r.error);
                    })
                  }
                >
                  Yes, turn the old links off
                </Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => setSure(false)}>
                  Keep this link
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" onClick={() => { setLinkNote(""); setSure(true); }}>
                Make a new link
              </Button>
            )}
            <span role="status" className="text-sm">{linkNote}</span>
          </div>
        </div>
      </section>

      <section className={card} aria-labelledby="gl-amounts">
        <h2 id="gl-amounts" className="text-lg font-semibold">Suggested gifts</h2>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">
          These numbers show on the giving list and on every personal sponsorship packet. They never show on the public site. {withNumber} of {SPONSOR_OPTIONS.length} have a dollar amount.
          {withNumber === 0 ? " With none set, the list shows every option with no numbers." : ""}
        </p>
        <form
          className="mt-4 space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            setSaved("");
            start(async () => {
              const r = await saveGivingAmounts(lines);
              if (r.success) setSaved("Saved. The list shows these now.");
              else setError(r.error);
            });
          }}
        >
          {SPONSOR_GROUPS.map((g) => (
            <fieldset key={g.id}>
              <legend className="text-sm font-semibold uppercase tracking-wide text-[var(--ff-muted)]">{g.title}</legend>
              <div className="mt-2 divide-y divide-[#E3E8F3] border-y border-[#E3E8F3]">
                {SPONSOR_OPTIONS.filter((o) => o.group === g.id).map((o) => {
                  const l = lines[o.id];
                  const group = amounts[o.id]?.group;
                  const shows = l.show === "none" ? "No number" : amountLabel({ amount: l.show === "talk" ? null : l.amount, unit: l.unit || undefined, note: l.note || undefined, group }) ?? "";
                  return (
                    <div key={o.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_9rem_7rem_8rem] sm:items-end">
                      <div>
                        <p className="font-medium">{o.name}</p>
                        <p className="text-xs text-[var(--ff-muted)]">Donors see: {l.show === "amount" && l.amount == null ? "(type an amount)" : shows}</p>
                      </div>
                      <label className="text-xs font-medium">
                        Show
                        <select className={select} value={l.show} onChange={(e) => set(o.id, { show: e.target.value as GivingLine["show"] })}>
                          <option value="amount">A dollar amount</option>
                          <option value="talk">Let&apos;s talk</option>
                          <option value="none">No number</option>
                        </select>
                      </label>
                      <label className="text-xs font-medium">
                        Dollars
                        <Input
                          inputMode="numeric"
                          disabled={l.show !== "amount"}
                          value={l.show === "amount" && l.amount != null ? String(l.amount) : ""}
                          onChange={(e) => {
                            const n = Number(e.target.value.replace(/[^\d]/g, ""));
                            set(o.id, { amount: n > 0 ? n : null });
                          }}
                        />
                      </label>
                      <label className="text-xs font-medium">
                        After it
                        <select className={select} disabled={l.show !== "amount"} value={l.unit === "group" ? "" : l.unit} onChange={(e) => set(o.id, { unit: e.target.value as GivingLine["unit"] })}>
                          {UNITS.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {l.show === "amount" && (
                        <label className="flex items-center gap-2 text-xs font-medium sm:col-span-4">
                          <input type="checkbox" className="h-4 w-4" checked={l.note === "and up"} onChange={(e) => set(o.id, { note: e.target.checked ? "and up" : "" })} />
                          Say &ldquo;and up&rdquo; after the amount
                          {l.note && l.note !== "and up" ? <span className="font-normal text-[var(--ff-muted)]">(it has a note now: &ldquo;{l.note}&rdquo;. Ticking this replaces it.)</span> : null}
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving" : "Save the suggested gifts"}
            </Button>
            {saved && <span role="status" className="text-sm font-medium text-green-700">{saved}</span>}
            {error && <span role="alert" className="text-sm font-medium text-red-700">{error}</span>}
          </div>
        </form>
      </section>
    </>
  );
}
