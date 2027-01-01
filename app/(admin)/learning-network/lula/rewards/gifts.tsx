"use client";

// Products companies offered: answer them, then count each box in.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { answerOffer, takeIn, type DeskReward } from "@/lib/actions/lula-reward-desk";
import { CONDITIONS, KINDS, OFFER_HOW, OFFER_STATES, type Offer } from "@/lib/lula/rewards";
import { SCHOOLS, type School } from "@/lib/lula/school";

type Act = (go: () => Promise<{ success: true } | { success: false; error: string }>, done: string) => Promise<boolean>;
const pick = "mt-1 block h-10 w-full rounded-md border border-[#CBD2E3] bg-white px-3 text-sm";
const area = "mt-1 block w-full rounded-md border border-[#CBD2E3] bg-white px-3 py-2 text-sm";
/** A place to start: 40 points for each dollar it's worth, in round numbers. Staff can change it. */
const suggest = (cents: number) => Math.max(100, Math.round((cents / 100) * 40 / 50) * 50);

function CountIn({ item, digital, rewards, act, busy, onDone }: { item: Offer["items"][number]; digital: boolean; rewards: DeskReward[]; act: Act; busy: boolean; onDone: () => void }) {
  const [rows, setRows] = useState([{ size: "", qty: Math.max(1, item.qty - item.got) }]);
  const [codes, setCodes] = useState("");
  const [d, setD] = useState({ reward: "", points: suggest(item.value_cents), schools: SCHOOLS.map((s) => s.id) as School[], open: true, bin: "" });
  const same = rewards.filter((r) => r.digital === digital && r.status !== "closed");
  return (
    <form method="post"
      className="mt-3 space-y-4 rounded-lg bg-[#F5F7FC] p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await act(() => takeIn({ item: item.id, reward: d.reward || null, points: d.points, schools: d.schools, open: d.open, bin: d.bin, counts: digital ? [] : rows.filter((r) => r.qty > 0), codes: digital ? codes : "" }), "Counted in and on the shelf.");
        if (ok) onDone();
      }}
    >
      {digital ? (
        <label className="block text-sm font-medium">
          Tickets or codes, one to a line
          <textarea required rows={5} value={codes} onChange={(e) => setCodes(e.target.value)} className={`${area} font-mono`} />
        </label>
      ) : (
        <fieldset>
          <legend className="text-sm font-medium">What&apos;s in the box? Leave the size empty if it has none.</legend>
          {rows.map((r, i) => (
            <div key={i} className="mt-2 flex items-center gap-2">
              <Input aria-label="Size" placeholder="Size" maxLength={12} value={r.size} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, size: e.target.value.trim() } : x)))} className="w-28" />
              <Input aria-label="How many" type="number" min={1} max={10000} value={r.qty || ""} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, qty: Number(e.target.value) } : x)))} className="w-28" />
              {rows.length > 1 && (
                <Button type="button" size="sm" variant="outline" onClick={() => setRows(rows.filter((_, k) => k !== i))}>
                  Remove
                </Button>
              )}
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => setRows([...rows, { size: "", qty: 1 }])}>
            Another size
          </Button>
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium">
          Put it with
          <select value={d.reward} onChange={(e) => setD({ ...d, reward: e.target.value })} className={pick}>
            <option value="">Something new on the shelf</option>
            {same.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        {!d.reward && (
          <>
            <label className="text-sm font-medium">
              Points it takes
              <Input type="number" min={1} max={100000} value={d.points || ""} onChange={(e) => setD({ ...d, points: Number(e.target.value) })} className="mt-1" />
            </label>
            {!digital && (
              <label className="text-sm font-medium">
                Where it&apos;s kept
                <Input maxLength={40} value={d.bin} onChange={(e) => setD({ ...d, bin: e.target.value })} className="mt-1" />
              </label>
            )}
          </>
        )}
      </div>
      {!d.reward && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {SCHOOLS.map((s) => (
            <label key={s.id} className="flex items-center gap-2">
              <input type="checkbox" checked={d.schools.includes(s.id)} onChange={(e) => setD({ ...d, schools: e.target.checked ? [...d.schools, s.id] : d.schools.filter((x) => x !== s.id) })} /> {s.name}
            </label>
          ))}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.open} onChange={(e) => setD({ ...d, open: e.target.checked })} /> Show it to kids now
          </label>
        </div>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          Count it in
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function OfferCard({ o, rewards, act, busy }: { o: Offer; rewards: DeskReward[]; act: Act; busy: boolean }) {
  const [note, setNote] = useState(o.staff_note);
  const [counting, setCounting] = useState<string | null>(null);
  const say = (a: Parameters<typeof answerOffer>[1], done: string) => act(() => answerOffer(o.id, a, note), done);
  const waiting = o.status === "new" || o.status === "talking";
  return (
    <article className="ff-light rounded-xl border border-[#CBD2E3] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{o.org}</h3>
          <p className="text-sm text-[var(--ff-muted)]">
            Gift {o.number}. {o.contact}, <a href={`mailto:${o.email}`} className="underline underline-offset-2">{o.email}</a>
            {o.phone && `, ${o.phone}`}
          </p>
          <p className="mt-1 text-sm">
            {OFFER_HOW[o.how]}
            {o.ready && `. Ready: ${o.ready}`}. {o.show_name ? "Kids can see their name." : "Keep their name off the shelf."}
          </p>
          {o.website && <p className="text-sm text-[var(--ff-muted)]">{o.website}</p>}
          {o.note && <p className="mt-2 max-w-xl whitespace-pre-line text-sm">{o.note}</p>}
        </div>
        <span className="rounded-md bg-[#E8EEFB] px-2.5 py-1 text-sm font-bold">{OFFER_STATES[o.status]}</span>
      </div>
      <ul className="mt-4 divide-y divide-[#E3E8F3] border-y border-[#E3E8F3]">
        {o.items.map((i) => (
          <li key={i.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>
                <span className="font-semibold">
                  {i.qty.toLocaleString("en-US")} {i.title}
                </span>
                <span className="block text-sm text-[var(--ff-muted)]">{[KINDS[i.kind], CONDITIONS[i.condition], i.sizes, i.value_cents > 0 && `they say $${(i.value_cents / 100).toLocaleString("en-US")} each`].filter(Boolean).join(", ")}</span>
              </p>
              {(o.status === "yes" || o.status === "in") && (
                <p className="flex items-center gap-3 text-sm font-semibold tabular-nums">
                  {i.got} of {i.qty} in
                  {counting !== i.id && (
                    <Button size="sm" variant={i.got >= i.qty ? "outline" : "default"} disabled={busy} onClick={() => setCounting(i.id)}>
                      {i.got ? "Count more" : "It's here"}
                    </Button>
                  )}
                </p>
              )}
            </div>
            {counting === i.id && <CountIn key={i.got} item={i} digital={o.how === "digital"} rewards={rewards} act={act} busy={busy} onDone={() => setCounting(null)} />}
          </li>
        ))}
      </ul>
      {(waiting || o.status === "yes") && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="min-w-64 flex-1 text-sm font-medium">
            Our notes (only staff see this)
            <Input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="mt-1" />
          </label>
          {waiting ? (
            <>
              <Button disabled={busy} onClick={() => say("yes", "Yes it is. We emailed them.")}>
                Yes, we want it
              </Button>
              {o.status === "new" && (
                <Button variant="outline" disabled={busy} onClick={() => say("talking", "Marked as talking.")}>
                  We&apos;re talking
                </Button>
              )}
              <Button variant="outline" disabled={busy} onClick={() => window.confirm("Say no? Write to them yourself. This doesn't send anything.") && say("no", "Marked no.")}>
                No
              </Button>
            </>
          ) : (
            <Button variant="outline" disabled={busy} onClick={() => say("in", "Closed.")}>
              That&apos;s everything they sent
            </Button>
          )}
        </div>
      )}
      {o.status === "in" && (
        <p className="mt-3 text-sm">
          All counted. An admin adds the gift in{" "}
          <a href="/donations/record" className="font-semibold text-[var(--ff-secondary)] underline underline-offset-4">
            Donations
          </a>{" "}
          so they get their written thank-you.
        </p>
      )}
    </article>
  );
}

export function Gifts({ offers, rewards, act, busy }: { offers: Offer[]; rewards: DeskReward[]; act: Act; busy: boolean }) {
  const open = offers.filter((o) => o.status !== "in" && o.status !== "no");
  const past = offers.filter((o) => !open.includes(o));
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-[var(--ff-muted)]">
        Companies sign up at{" "}
        <a href="/get-involved/give-products" className="font-semibold text-[var(--ff-secondary)] underline underline-offset-4">
          Give products
        </a>
        . We tell them to hold everything until somebody here says yes.
      </p>
      {open.map((o) => (
        <OfferCard key={o.id} o={o} rewards={rewards} act={act} busy={busy} />
      ))}
      {!open.length && <p className="text-sm">No offers waiting.</p>}
      {past.length > 0 && (
        <details>
          <summary className="cursor-pointer py-2 font-semibold">Finished ({past.length})</summary>
          <div className="mt-3 space-y-4">
            {past.map((o) => (
              <OfferCard key={o.id} o={o} rewards={rewards} act={act} busy={busy} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
