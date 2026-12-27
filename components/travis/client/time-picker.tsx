"use client";

// Pick a day, then a time. Used to book and to move an appointment.

import { useMemo, useState } from "react";
import { Button, Field, Notice, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";
import { bookMyTime } from "@/lib/actions/travis-client";
import { LA, whenLA } from "@/lib/travis/labels";
import type { Via } from "@/lib/travis/client";
import type { ClientDesk } from "@/lib/travis/types";

const KIND = { call: "Phone call", video: "Video call", in_person: "In person" } as const;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: LA, weekday: "short", month: "short", day: "numeric" });
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: LA, hour: "numeric", minute: "2-digit" });

export function TimePicker({ via, booking, move, onDone, onTaken, onCancel }: {
  via: Via;
  booking: ClientDesk["booking"];
  /** The appointment being moved, if any. */
  move?: string;
  onDone: (said: string) => void;
  /** Someone else got it first: load the times again. */
  onTaken: () => void;
  onCancel: () => void;
}) {
  const days = useMemo(() => {
    const m = new Map<string, ClientDesk["booking"]["openings"]>();
    for (const o of booking.openings) m.set(day(o.startsAt), [...(m.get(day(o.startsAt)) ?? []), o]);
    return [...m];
  }, [booking.openings]);
  const [picked, setPicked] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [kind, setKind] = useState(booking.kinds[0] ?? "call");
  const [about, setAbout] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = days.find(([d]) => d === picked) ?? days[0];
  const chosen = booking.openings.find((o) => o.startsAt === time);

  if (!open) return <Notice tone="warn">There are no open times right now. Email hello@4everforward.net and we&apos;ll find one.</Notice>;

  return (
    <div>
      <p className="font-medium" id="pick-day">Pick a day</p>
      <ul className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-2" aria-labelledby="pick-day">
        {days.map(([d]) => (
          <li key={d}>
            <button type="button" aria-pressed={d === open[0]} onClick={() => { setPicked(d); setTime(null); }} className={cn("min-h-11 whitespace-nowrap rounded-lg border px-3.5 text-sm font-semibold", d === open[0] ? "border-[#0F1E45] bg-[#0F1E45] text-white" : "border-[#6B7695] bg-white hover:border-[#0F1E45]")}>
              {d}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-medium" id="pick-time">Pick a time <span className="font-normal text-[var(--ff-muted)]">({open[1][0].minutes} minutes, Los Angeles time)</span></p>
      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-labelledby="pick-time">
        {open[1].map((o) => (
          <li key={o.startsAt}>
            <button type="button" aria-pressed={time === o.startsAt} onClick={() => setTime(o.startsAt)} className={cn("min-h-11 w-full rounded-lg border text-sm font-semibold tabular-nums", time === o.startsAt ? "border-[#0F1E45] bg-[#F2A93B]" : "border-[#6B7695] bg-white hover:border-[#0F1E45]")}>
              {clock(o.startsAt)}
            </button>
          </li>
        ))}
      </ul>
      {chosen && (
        <div className="mt-5 space-y-4">
          {booking.kinds.length > 1 && (
            <Field label="How should we meet?">
              <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputClass}>
                {booking.kinds.map((k) => <option key={k} value={k}>{KIND[k]}</option>)}
              </select>
            </Field>
          )}
          {!move && (
            <Field label="Anything you want to talk about? (optional)">
              <input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={300} className={inputClass} />
            </Field>
          )}
        </div>
      )}
      {error && <div className="mt-4" role="alert"><Notice>{error}</Notice></div>}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button
          size="lg"
          disabled={!chosen}
          busy={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const r = await bookMyTime(via, { startsAt: chosen!.startsAt, kind, about, move });
            setBusy(false);
            if (r.success) return onDone(r.data);
            setError(r.error);
            setTime(null);
            onTaken();
          }}
        >
          {chosen ? `${move ? "Move to" : "Book"} ${whenLA(chosen.startsAt)}` : "Pick a time"}
        </Button>
        <Button size="lg" variant="ghost" onClick={onCancel}>Not now</Button>
      </div>
    </div>
  );
}
