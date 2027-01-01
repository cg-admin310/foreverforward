"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sendReport } from "@/lib/actions/lula-rewards";
import { REPORT_MIN, REPORT_POINTS, REPORT_REPLIES, type BookReport } from "@/lib/lula/rewards";
import type { School } from "@/lib/lula/school";
import { box } from "@/components/lula/family/fields";
import { useRun } from "@/components/lula/use-run";

const EMPTY = { book: "", author: "", about: "", moment: "", think: "" };
const ASK: Record<School, [string, string, string]> = {
  elementary: ["What happens in the book?", "What part did you like best?", "Would you tell a friend to read it? Why?"],
  middle: ["What happens, in your own words?", "Pick one moment that mattered. What changed?", "What do you think the writer wants you to see? Say why."],
  high: ["What's it about, in your own words?", "Pick one passage or scene. How does the writer make it work?", "What's the writer arguing, and are you convinced? Back it up with the book."],
};

/** What they've typed so far, on this device, so a closed tab doesn't eat it. */
const KEY = "lula:report";

export function Reports({ list, school, canSend }: { list: BookReport[]; school: School; canSend: boolean }) {
  const { busy, run, note } = useRun();
  const [id, setId] = useState<string | null>(null);
  const [v, setV] = useState(EMPTY);
  useEffect(() => {
    try {
      const kept = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // The draft lives in this browser, so it can only be read here.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (kept) setV({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, String(kept[k] ?? "").slice(0, 3000)])) });
    } catch {}
  }, []);
  useEffect(() => {
    try {
      if (Object.values(v).some(Boolean)) localStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  }, [v]);
  const min = REPORT_MIN[school];
  const area = (k: "about" | "moment" | "think", n: 0 | 1 | 2) => {
    const more = min[n] - v[k].trim().length;
    return (
      <label className="block text-lg font-semibold">
        {ASK[school][n]}
        <textarea rows={school === "elementary" ? 3 : 5} maxLength={3000} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box} />
        <span className="mt-1 block text-sm font-normal text-[var(--soft)]">{more > 0 ? `About ${Math.max(1, Math.ceil(more / 5))} more word${more > 5 ? "s" : ""}` : "That's enough. Add more if you want"}</span>
      </label>
    );
  };
  return (
    <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
      {canSend ? (
        <form method="post"
          id="report"
          className="space-y-6 scroll-mt-32 rounded-2xl bg-[var(--panel)] p-5 sm:p-8"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => sendReport({ id, ...v }), "Turned in. We read every one, so give us a few days.")) {
              setV(EMPTY);
              localStorage.removeItem(KEY);
              setId(null);
            }
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-lg font-semibold">
              Book
              <input required maxLength={120} value={v.book} onChange={(e) => setV({ ...v, book: e.target.value })} className={box} />
            </label>
            <label className="text-lg font-semibold">
              Who wrote it
              <input required maxLength={100} value={v.author} onChange={(e) => setV({ ...v, author: e.target.value })} className={box} />
            </label>
          </div>
          {area("about", 0)}
          {area("moment", 1)}
          {area("think", 2)}
          <p className="text-[var(--soft)]">Leave out your last name, school and address. Your grown-up can read this too.</p>
          <button type="submit" className="lula-btn text-lg" disabled={busy}>
            {busy ? "Sending…" : id ? "Send it again" : "Turn it in"}
          </button>
          {note}
        </form>
      ) : (
        <div className="self-start rounded-2xl bg-[var(--panel)] p-6 text-lg leading-relaxed">
          <p>Reports go in under your account, so we know whose points to add. A parent or guardian sets one up with you.</p>
          <Link href="/lula/family" className="lula-btn mt-5">
            Show a grown-up
          </Link>
        </div>
      )}
      <section>
        <h2 className="text-2xl font-extrabold">Your reports</h2>
        {list.length ? (
          <ul className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {list.map((r) => (
              <li key={r.id} className="py-4">
                <p className="flex items-baseline justify-between gap-4 text-lg font-bold">
                  {r.book}
                  {r.status === "approved" && <span className="text-[var(--gold)]">+{REPORT_POINTS}</span>}
                </p>
                <p className="mt-0.5 text-[var(--soft)]">{r.status === "review" ? "We're reading it" : r.reply !== null && REPORT_REPLIES[r.reply]?.text}</p>
                {r.status === "again" && (
                  <button
                    type="button"
                    className="mt-1 min-h-11 font-bold underline underline-offset-4"
                    onClick={() => {
                      setId(r.id);
                      setV({ book: r.book, author: r.author, about: r.about, moment: r.moment, think: r.think });
                      document.getElementById("report")?.scrollIntoView({ block: "start" });
                    }}
                  >
                    Fix it and send it again
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-lg text-[var(--soft)]">None yet. Comics, true stories and books you listened to all count.</p>
        )}
      </section>
    </div>
  );
}
