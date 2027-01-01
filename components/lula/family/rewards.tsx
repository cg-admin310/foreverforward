"use client";

// Rewards and book reports, on a parent's page. A reward only moves when they say so.

import { useState } from "react";
import { answerReward, type FamilyRewards } from "@/lib/actions/lula-rewards";
import { setPrizes, type FamilyKid } from "@/lib/actions/lula-family";
import type { Open } from "@/lib/lula/open-names";
import { REPORT_REPLIES, twin, type How } from "@/lib/lula/rewards";
import { cn } from "@/lib/utils";
import { useRun } from "@/components/lula/use-run";
import { box } from "./fields";

type FamilyOrder = FamilyRewards["orders"][number];

function Ask({ o, kid, open }: { o: FamilyOrder; kid: string; open: boolean }) {
  const { busy, run, note } = useRun();
  const [how, setHow] = useState<How>(o.digital ? "digital" : o.how === "pickup" && o.pickup ? "pickup" : o.ships ? "ship" : "pickup");
  const [to, setTo] = useState("");
  return (
    <form method="post"
      className="mt-4 rounded-xl border-2 border-[var(--gold)] p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => answerReward({ id: o.id, how, to }), o.digital ? "Got it. Check your email. It'll be on this page too." : "Got it. We'll email you when it's on the way.");
      }}
    >
      <p className="text-lg font-bold">
        {kid} asked for: {o.title}
        {o.size && `, size ${o.size}`}
      </p>
      <p className="mt-1 text-[var(--soft)]">{o.points.toLocaleString("en-US")} points, which they earned. It costs you nothing.{twin(o.wear ?? "") && " Their avatar gets a matching one when you say yes."}</p>
      {!open && <p className="mt-3 text-lg">Real-life prizes are closed for everyone right now, so you can&apos;t say yes yet. {kid}&apos;s points stay set aside for this one. Say no and they go back.</p>}
      {open && o.digital && <p className="mt-3 text-lg">It&apos;s digital, so we email it to you, not to them.</p>}
      <fieldset className="mt-4" hidden={o.digital || !open}>
        <legend className="font-semibold">{o.how ? `${kid} would like ${o.how === "ship" ? "it shipped home" : "to pick it up at an event"}. You decide.` : "How should they get it?"}</legend>
        <div className="mt-1 flex flex-wrap gap-x-6">
          {o.ships && (
            <label className="flex min-h-11 items-center gap-2.5">
              <input type="radio" name={o.id} checked={how === "ship"} onChange={() => setHow("ship")} className="h-5 w-5" /> Ship it to us
            </label>
          )}
          {o.pickup && (
            <label className="flex min-h-11 items-center gap-2.5">
              <input type="radio" name={o.id} checked={how === "pickup"} onChange={() => setHow("pickup")} className="h-5 w-5" /> We&apos;ll pick it up at an event
            </label>
          )}
        </div>
      </fieldset>
      {open && how === "ship" && (
        <label className="mt-3 block max-w-lg font-semibold">
          Name and full address
          <textarea required rows={3} maxLength={400} autoComplete="off" value={to} onChange={(e) => setTo(e.target.value)} className={box} />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">Only the staff who pack it see this. We erase it once it arrives.</span>
        </label>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-6">
        {open && (
          <button type="submit" className="lula-btn" disabled={busy}>
            Yes, send it
          </button>
        )}
        <button type="button" disabled={busy} className="min-h-11 font-semibold underline underline-offset-4" onClick={() => run(() => answerReward({ id: o.id, how: "no" }), `No problem. ${kid}'s points went back.`)}>
          Not this one
        </button>
      </div>
      {note}
    </form>
  );
}

/** The parent's own yes to real things. Off, the kid can still look and save up. */
function Prizes({ kid, open }: { kid: FamilyKid; open: boolean }) {
  const { busy, run, note } = useRun();
  const [tapped, setTapped] = useState<boolean | null>(null);
  const on = tapped ?? kid.prizes;
  const stuck = !open && !on;
  return (
    <div className="mt-5 max-w-2xl rounded-xl bg-[var(--deep)] px-5">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={busy || stuck}
        onClick={async () => {
          setTapped(!on);
          if (!(await run(() => setPrizes(kid.id, !on), "Saved."))) setTapped(null);
        }}
        className="flex w-full items-center gap-4 py-4 text-left disabled:cursor-not-allowed"
      >
        <span className={cn("flex-1", stuck && "opacity-60")}>
          <span className="block text-lg font-bold">Real-life prizes</span>
          <span className="block leading-snug text-[var(--soft)]">
            {!open ? `Closed for everyone right now. ${kid.name} can still earn points.${on ? " Your yes is waiting." : ""}` : on ? `${kid.name} can ask. Nothing moves until you say yes to that one, and only you type an address.` : `${kid.name} can look and save up, but can't ask for anything real.`}
            {open && on && !kid.talked && " Starts after we've talked with you."}
          </span>
        </span>
        <span aria-hidden className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-[#45F0A0]" : "bg-[var(--line)]", stuck && "opacity-60")}>
          <span className={cn("absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform", on && "translate-x-6")} />
        </span>
      </button>
      {note}
    </div>
  );
}

const TEXT = { asked: "Waiting on you", yes: "We're packing it", sent: "", done: "Delivered", no: "Called off" };
export function KidRewards({ kid, data, open }: { kid: FamilyKid; data: FamilyRewards; open: Open }) {
  const orders = data.orders.filter((o) => o.kid === kid.id);
  const reports = data.reports.filter((r) => r.kid === kid.id);
  const past = orders.filter((o) => o.status !== "asked").slice(0, 6);
  return (
    <div>
      <h3 className="text-xl font-extrabold">Rewards</h3>
      <p className="mt-1 text-lg">
        {kid.name} has {(data.points[kid.id] ?? 0).toLocaleString("en-US")} points to spend.{" "}
        <a href={kid.school === "elementary" ? "/lula/little/rewards" : "/lula/rewards"} className="font-semibold underline underline-offset-4">
          See what they can trade for
        </a>
      </p>
      <Prizes kid={kid} open={open.prizes} />
      {orders
        .filter((o) => o.status === "asked")
        .map((o) => (
          <Ask key={o.id} o={o} kid={kid.name} open={open.prizes} />
        ))}
      {past.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {past.map((o) => (
            <li key={o.id} className="py-3">
              <p className="flex justify-between gap-4">
                <span className="font-semibold">
                  {o.title}
                  {o.size && `, size ${o.size}`}
                </span>
                <span className="text-[var(--soft)]">{o.status === "sent" ? (o.how === "ship" ? "Shipped" : "Ready to pick up") : TEXT[o.status]}</span>
              </p>
              {o.note && (o.status === "sent" || (o.how === "digital" && o.status === "done")) && <p className="mt-1 break-words text-[var(--soft)]">{o.how === "digital" ? <>Your code or ticket: <strong className="select-all text-white">{o.note}</strong></> : o.note}</p>}
            </li>
          ))}
        </ul>
      )}
      {reports.length > 0 && (
        <details className="mt-4 rounded-xl bg-[var(--deep)] p-4">
          <summary className="cursor-pointer font-bold">
            Book reports ({reports.length})
          </summary>
          <ul className="mt-3 space-y-5">
            {reports.map((r) => (
              <li key={r.id} className="leading-relaxed">
                <p className="text-lg font-bold">
                  {r.book} <span className="font-normal text-[var(--soft)]">by {r.author}</span>
                </p>
                {[r.about, r.moment, r.think].map((t, i) => (
                  <p key={i} className="mt-2 whitespace-pre-line">
                    {t}
                  </p>
                ))}
                <p className="mt-2 font-semibold text-[var(--soft)]">{r.status === "review" ? "We're reading it" : `We said: ${r.reply !== null ? REPORT_REPLIES[r.reply]?.text : ""}`}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
