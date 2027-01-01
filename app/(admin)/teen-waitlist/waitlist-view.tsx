"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Undo2 } from "lucide-react";
import { setTeenTold, type TeenWaitlistRow } from "@/lib/actions/teen-waitlist";

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" });
const parents = (n: number) => (n === 1 ? "1 parent" : `${n} parents`);

const BUTTON =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40";

export function WaitlistView({ waiting, told }: { waiting: TeenWaitlistRow[]; told: TeenWaitlistRow[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [saving, startSaving] = useTransition();

  // Only people still in line count, so a stale tick can't be acted on.
  const chosen = waiting.filter((p) => picked.includes(p.id));
  const all = waiting.length > 0 && chosen.length === waiting.length;

  async function copy() {
    try {
      await navigator.clipboard.writeText(chosen.map((p) => p.email).join(", "));
      setNote({ text: `Copied ${chosen.length === 1 ? "1 email" : `${chosen.length} emails`}. Paste them in Bcc, so parents don't see each other's addresses. Tell them they can reply to come off the list.` });
    } catch {
      setNote({ text: "Your browser blocked copying. Select the emails in the list and copy them by hand.", bad: true });
    }
  }

  function move(people: TeenWaitlistRow[], toTold: boolean) {
    startSaving(async () => {
      const res = await setTeenTold(people.map((p) => p.id), toTold).catch(() => ({ success: false as const, error: "That didn't save. Try again." }));
      if (!res.success) return setNote({ text: res.error, bad: true });
      setPicked([]);
      setNote({ text: toTold ? `${parents(people.length)} marked as told.` : `${people[0].email} is back in line.` });
    });
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="waiting-title" className="rounded-2xl border border-[#D5DBEA] bg-white ff-light">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5DBEA] p-5">
          <h2 id="waiting-title" className="text-lg font-semibold text-[#0F1E45]">
            {parents(waiting.length)} waiting
          </h2>
          {waiting.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!chosen.length} onClick={copy} className={`${BUTTON} border-[#C2CADD] bg-white text-[#0F1E45] hover:bg-[#F0F3FA]`}>
                <Copy className="h-4 w-4" aria-hidden /> Copy emails
              </button>
              <button type="button" disabled={!chosen.length || saving} onClick={() => move(chosen, true)} className={`${BUTTON} border-[#5B7FD1]/40 bg-[#E8EEFB] text-[var(--ff-secondary)] hover:bg-[#dbe5f9]`}>
                <Check className="h-4 w-4" aria-hidden /> Mark as told
              </button>
            </div>
          )}
        </div>
        <p role="status" className={note ? `px-5 pt-4 text-sm font-medium ${note.bad ? "text-[#B42318]" : "text-[#0F1E45]"}` : "sr-only"}>
          {note?.text}
        </p>
        {waiting.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ff-muted)]">Nobody is waiting right now. New requests show up here, and the team gets an email.</p>
        ) : (
          <ul className="p-2">
            <li>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-[#0F1E45] hover:bg-[#F5F7FC]">
                <input type="checkbox" checked={all} onChange={() => setPicked(all ? [] : waiting.map((p) => p.id))} className="h-5 w-5 accent-[#0F1E45]" />
                Select everyone
              </label>
            </li>
            {waiting.map((p) => (
              <li key={p.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-[#F5F7FC]">
                  <input
                    type="checkbox"
                    checked={picked.includes(p.id)}
                    onChange={() => setPicked((was) => (was.includes(p.id) ? was.filter((x) => x !== p.id) : [...was, p.id]))}
                    className="h-5 w-5 shrink-0 accent-[#0F1E45]"
                  />
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                    <span className="block break-all text-[#0F1E45]">{p.email}</span>
                    <span className="block text-[var(--ff-muted)] sm:shrink-0">
                      {p.asked ? `Asked ${day(p.asked)}` : "Date not recorded"}
                      {p.told && `, last told ${day(p.told)}`}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {told.length > 0 && (
        <section aria-labelledby="told-title" className="rounded-2xl border border-[#D5DBEA] bg-white ff-light">
          <h2 id="told-title" className="border-b border-[#D5DBEA] p-5 text-lg font-semibold text-[#0F1E45]">
            {parents(told.length)} already told
          </h2>
          <ul className="p-2">
            {told.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                  <span className="block break-all text-[#0F1E45]">{p.email}</span>
                  <span className="block text-[var(--ff-muted)] sm:shrink-0">{p.told ? `Told ${day(p.told)}` : "Told"}</span>
                </span>
                <button type="button" disabled={saving} onClick={() => move([p], false)} aria-label={`Put ${p.email} back in line`} className={`${BUTTON} shrink-0 border-[#C2CADD] bg-white text-[#0F1E45] hover:bg-[#F0F3FA]`}>
                  <Undo2 className="h-4 w-4" aria-hidden /> Put back
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
