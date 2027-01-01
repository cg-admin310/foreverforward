"use client";

import { useState } from "react";
import { askLula } from "@/lib/actions/lula-tutors";
import { BUCKETS } from "@/lib/lula/buckets";

const box = "mt-1.5 min-h-12 w-full rounded-xl bg-white px-4 py-2.5 text-[var(--ink)]";

/** Pass `tutor` and `times` to ask for one tutor at a time they teach. */
export function AskForm({ about, little, subject = "", tutor = "", times = [] }: { /** Kindergarten to 5th, for the Littles side. */ little?: boolean; about: "tutor" | "teach"; subject?: string; tutor?: string; times?: string[] }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "sent") return <p role="status" className="rounded-2xl bg-[var(--panel)] p-6 text-lg font-semibold">Got it. Someone from Forever Forward will write back to you.</p>;
  return (
    <form method="post"
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "");
        setState("busy");
        setError(null);
        const r = await askLula({ about, tutor, time: get("time"), name: get("name"), email: get("email"), phone: get("phone"), grade: get("grade"), subject: get("subject"), note: get("note"), adult: f.get("adult") === "on", website: get("website") }).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
        if (r.success) return setState("sent");
        setState("idle");
        setError(r.error);
      }}
    >
      <label className="font-semibold">
        Your name
        <input name="name" required maxLength={120} autoComplete="name" className={box} />
      </label>
      <label className="font-semibold">
        Your email
        <input name="email" type="email" required maxLength={200} autoComplete="email" className={box} />
      </label>
      <label className="font-semibold">
        Phone (optional)
        <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={box} />
      </label>
      {about !== "teach" ? (
        <label className="font-semibold">
          Your kid&apos;s grade
          <select name="grade" className={box} defaultValue={little ? "Kindergarten" : "6th"}>
            {(little ? ["Kindergarten", "1st", "2nd", "3rd", "4th", "5th"] : ["6th", "7th", "8th", "9th", "10th", "11th", "12th"]).map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      ) : (
        <span className="hidden sm:block" />
      )}
      {times.length > 0 && (
        <label className="font-semibold sm:col-span-2">
          When works?
          <select name="time" className={box}>
            {[...times, "None of these work for us"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      )}
      <label className="font-semibold sm:col-span-2">
        Subject
        <select name="subject" className={box} defaultValue={subject || BUCKETS[0].name}>
          {[...BUCKETS.map((b) => b.name), "Not sure yet"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="font-semibold sm:col-span-2">
        Anything we should know? (optional)
        <textarea name="note" rows={3} maxLength={1000} className={box} placeholder={about === "teach" ? "What you teach and where" : "Please leave out your kid's full name"} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" defaultValue="" />
      <label className="flex items-center gap-3 font-semibold sm:col-span-2">
        <input name="adult" type="checkbox" required className="h-6 w-6 accent-[#FFC93C]" />
        {about === "teach" ? "I'm 18 or older" : "I'm the parent, guardian or another adult in charge"}
      </label>
      {error && (
        <p role="alert" className="font-semibold text-[#FFB3A1] sm:col-span-2">
          {error}
        </p>
      )}
      <button type="submit" className="lula-btn justify-self-start" disabled={state === "busy"}>
        {state === "busy" ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
