"use client";

import { useState } from "react";
import { writeHome, type Student } from "@/lib/actions/lula-notes";

const box = "mt-1.5 block min-h-12 w-full rounded-xl bg-white px-4 py-2.5 font-normal text-[var(--ink)]";

export function WriteHome({ students }: { students: Student[] }) {
  const [kid, setKid] = useState(students[0]?.id ?? "");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ good: boolean; text: string } | null>(null);
  return (
    <section className="mt-20 max-w-3xl">
      <h2 className="lula-shout text-4xl">Write home</h2>
      <p className="mt-3 text-lg text-[var(--soft)]">
        {students.length ? "Tell a parent or guardian how it's going. They get an email, and it stays on their family page. The kid doesn't see it." : "When kids join your classes, you can send their parent or guardian a note from here."}
      </p>
      {students.length > 0 && (
        <form
          className="mt-6 space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setSaid(null);
            const r = await writeHome({ kid, body }).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
            setBusy(false);
            if (r.success) setBody("");
            setSaid(r.success ? { good: true, text: "Sent." } : { good: false, text: r.error });
          }}
        >
          <label className="block font-semibold">
            About
            <select value={kid} onChange={(e) => setKid(e.target.value)} className={box}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.classes.join(", ")})
                </option>
              ))}
            </select>
          </label>
          <label className="block font-semibold">
            Your note
            <textarea required minLength={10} maxLength={1000} rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What went well, and one thing to try at home" className={box} />
          </label>
          <button type="submit" className="lula-btn" disabled={busy}>
            {busy ? "Sending…" : "Send it home"}
          </button>
          {said && (
            <p role={said.good ? "status" : "alert"} className={said.good ? "font-semibold text-[#45F0A0]" : "font-semibold text-[#FFB3A1]"}>
              {said.text}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
