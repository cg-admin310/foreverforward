"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { saveTutorProfile } from "@/lib/actions/lula-tutors";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { DAYS, PATTERNS, TUTOR_BACKS, TUTOR_COLORS, type Pattern, type Slot } from "@/lib/lula/tutor-style";
import type { Tutor, TutorVideo } from "@/lib/lula/tutors";
import { Banner } from "./banner";
import { PhotoBox, Videos } from "./studio-media";

const box = "mt-1.5 min-h-12 w-full rounded-xl bg-white px-4 py-2.5 text-[var(--ink)]";
const small = "min-h-11 rounded-lg bg-white px-2.5 text-[var(--ink)]";
const STATUS = { draft: "Not sent yet", review: "Waiting for Forever Forward to approve it. Kids can't see it yet.", approved: "Live", paused: "Paused by Forever Forward. Email us with questions." };

type Msg = { ok: boolean; text: string } | null;
function Note({ note }: { note: Msg }) {
  if (!note) return null;
  return (
    <p role={note.ok ? "status" : "alert"} className={cn("font-semibold", !note.ok && "text-[#FFB3A1]")}>
      {note.text}
    </p>
  );
}

export function Studio({ tutor, videos }: { tutor: Tutor | null; videos: TutorVideo[] }) {
  const router = useRouter();
  const [subjects, setSubjects] = useState<BucketId[]>(tutor?.subjects ?? []);
  const [color, setColor] = useState(tutor?.color ?? TUTOR_COLORS[0]);
  const [back, setBack] = useState(tutor?.color2 ?? TUTOR_BACKS[0]);
  const [pattern, setPattern] = useState<Pattern>(tutor?.pattern ?? "orbit");
  const [hours, setHours] = useState<Slot[]>(tutor?.hours ?? []);
  const slot = (i: number, p: Partial<Slot>) => setHours(hours.map((h, k) => (k === i ? { ...h, ...p } : h)));
  const [note, setNote] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  async function run(act: () => Promise<{ success: true } | { success: false; error: string }>, done: string) {
    setBusy(true);
    const r = await act().catch(() => ({ success: false as const, error: "That didn't save. Check your connection." }));
    setBusy(false);
    setNote({ ok: r.success, text: r.success ? done : r.error });
    if (r.success) router.refresh();
    return r.success;
  }
  return (
    <div className="grid gap-14 lg:grid-cols-2">
      <section>
        <h2 className="lula-shout text-3xl">Your profile</h2>
        <p className="mt-2 text-[var(--soft)]">{STATUS[tutor?.status ?? "draft"]}</p>
        <PhotoBox tutor={tutor} />
        <form method="post"
          className="mt-6 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const get = (k: string) => String(f.get(k) ?? "");
            void run(() => saveTutorProfile({ display_name: get("display_name"), headline: get("headline"), subjects, how_i_teach: get("how_i_teach"), interests: get("interests").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 6), ask_me: get("ask_me"), color, color2: back, pattern, hours, bio: get("bio"), credentials: get("credentials").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8) }), "Saved.");
          }}
        >
          <label className="block font-semibold">
            Name kids see
            <input name="display_name" defaultValue={tutor?.display_name} required maxLength={40} placeholder="Ms. Dana, Coach Lee" className={box} />
          </label>
          <label className="block font-semibold">
            One line about you
            <input name="headline" defaultValue={tutor?.headline} required maxLength={90} className={box} />
          </label>
          <fieldset>
            <legend className="font-semibold">What you teach</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {BUCKETS.map((b) => {
                const on = subjects.includes(b.id);
                return (
                  <button key={b.id} type="button" aria-pressed={on} onClick={() => setSubjects(on ? subjects.filter((s) => s !== b.id) : [...subjects, b.id])} className="min-h-12 rounded-xl px-4 font-bold" style={on ? { background: b.color, color: "#0F1E45" } : { background: "var(--panel)" }}>
                    {b.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="block font-semibold">
            About you
            <textarea name="bio" defaultValue={tutor?.bio} rows={5} maxLength={1200} placeholder="Where you're from, how you got into this, what you want kids to walk away with" className={box} />
          </label>
          <label className="block font-semibold">
            Credentials, one per line
            <textarea name="credentials" defaultValue={tutor?.credentials.join("\n")} rows={3} maxLength={1000} placeholder="Teaching credential, degree, years in the classroom" className={box} />
          </label>
          <label className="block font-semibold">
            How you teach
            <textarea name="how_i_teach" defaultValue={tutor?.how_i_teach} required rows={4} maxLength={600} className={box} />
          </label>
          <label className="block font-semibold">
            What you&apos;re into, with commas between
            <input name="interests" defaultValue={tutor?.interests.join(", ")} maxLength={200} placeholder="chess, roller skating, sci-fi" className={box} />
          </label>
          <label className="block font-semibold">
            Ask me about (optional)
            <input name="ask_me" defaultValue={tutor?.ask_me} maxLength={120} className={box} />
          </label>
          <fieldset>
            <legend className="font-semibold">Hours you can teach</legend>
            <ul className="mt-2 space-y-2">
              {hours.map((h, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--panel)] p-3">
                  <select aria-label="Day" value={h.day} onChange={(e) => slot(i, { day: Number(e.target.value) })} className={small}>
                    {DAYS.map((d, k) => (
                      <option key={d} value={k}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input type="time" aria-label="From" required value={h.from} onChange={(e) => slot(i, { from: e.target.value })} className={small} />
                  to
                  <input type="time" aria-label="To" required value={h.to} onChange={(e) => slot(i, { to: e.target.value })} className={small} />
                  <select aria-label="Kind" value={h.kind} onChange={(e) => slot(i, { kind: e.target.value as Slot["kind"] })} className={small}>
                    <option value="one">One on one</option>
                    <option value="group">Small group</option>
                  </select>
                  <button type="button" className="min-h-11 px-2 font-semibold underline underline-offset-4" onClick={() => setHours(hours.filter((_, k) => k !== i))}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            {hours.length < 14 && (
              <button type="button" className="lula-btn lula-btn-quiet mt-3" onClick={() => setHours([...hours, { day: 1, from: "15:30", to: "16:30", kind: "one" }])}>
                Add a time
              </button>
            )}
          </fieldset>
          <fieldset>
            <legend className="font-semibold">Your look</legend>
            <Banner color={color} back={back} pattern={pattern} className="mt-2 h-32 w-full rounded-2xl" />
            <div className="mt-3 flex flex-wrap gap-2">
              {TUTOR_COLORS.map((c, i) => (
                <button key={c} type="button" aria-label={`Color ${i + 1}`} aria-pressed={color === c} onClick={() => setColor(c)} className={cn("h-11 w-11 rounded-full border-4 border-[var(--ink)]", color === c && "outline-3 outline-white")} style={{ background: c }} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {TUTOR_BACKS.map((c, i) => (
                <button key={c} type="button" aria-label={`Background ${i + 1}`} aria-pressed={back === c} onClick={() => setBack(c)} className={cn("h-11 w-11 rounded-xl border-2 border-[var(--line)]", back === c && "outline-3 outline-white")} style={{ background: c }} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {PATTERNS.map((p) => (
                <button key={p} type="button" aria-pressed={pattern === p} onClick={() => setPattern(p)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-4 font-semibold capitalize", pattern === p && "bg-white text-[var(--ink)]")}>
                  {p}
                </button>
              ))}
            </div>
          </fieldset>
          <Note note={note} />
          <button type="submit" className="lula-btn" disabled={busy}>
            {tutor ? "Save and send for review" : "Send for review"}
          </button>
          {tutor?.status === "approved" && <p className="text-sm text-[var(--soft)]">New words or a new photo take your page down until we approve them. Colors and hours change right away.</p>}
        </form>
      </section>

      <div className="space-y-14">
      <Videos videos={videos} ready={!!tutor} />
      </div>
    </div>
  );
}
