"use client";

// The first thing an educator sees: the clock, what's next, and what still
// needs them.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { box } from "@/components/lula/family/fields";
import { cancelSession, draftSessionPlan, finishSession, savePlan, startSession, type Teaching } from "@/lib/actions/lula-tutoring";
import { bucket } from "@/lib/lula/buckets";
import type { SessionPlan } from "@/lib/lula/session-plan";
import { hoursText, LA, money, PLACE, WENT, whenText, type Session } from "@/lib/lula/tutoring-shared";
import { cn } from "@/lib/utils";
import { SessionForm, type Mode } from "./session-form";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-7";
const link = "min-h-11 font-semibold underline underline-offset-4";
const who = (s: Session) => s.kids.map((k) => k.name).join(", ");
const clockText = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: LA, hour: "numeric", minute: "2-digit" });

function Clock({ from }: { from: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => (clearTimeout(first), clearInterval(t));
  }, []);
  const s = now === null ? 0 : Math.max(0, Math.floor((now - Date.parse(from)) / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <p className="lula-shout text-6xl tabular-nums" role="timer">
      {now === null ? "--:--" : `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`}
    </p>
  );
}

function Live({ s, link: video, onDone }: { s: Session; link: string; onDone: (t: string) => void }) {
  const { busy, run, note } = useRun();
  const [finishing, setFinishing] = useState(false);
  const [kids, setKids] = useState(s.kids.map((k) => ({ id: k.id, name: k.name, came: true, went: null as number | null, did: "" })));
  const [forgot, setForgot] = useState(false);
  const [stopped, setStopped] = useState("");
  const set = (i: number, p: Partial<(typeof kids)[number]>) => setKids(kids.map((k, n) => (n === i ? { ...k, ...p } : k)));
  return (
    <section className="rounded-2xl border-2 border-[#45F0A0] bg-[var(--panel)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-extrabold">With {who(s)}</h2>
          <p className="mt-1 text-lg text-[var(--soft)]">
            {bucket(s.bucket).name}. Started at {s.beganAt && clockText(s.beganAt)}, planned for {hoursText(s.planned)}.
          </p>
        </div>
        {s.beganAt && <Clock from={s.beganAt} />}
      </div>
      {s.plan && !finishing && <p className="mt-5 max-w-3xl whitespace-pre-wrap rounded-xl bg-[var(--deep)] p-4 leading-relaxed">{s.plan}</p>}
      {!finishing ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="lula-btn text-lg" onClick={() => setFinishing(true)}>
            Finish
          </button>
          {s.place === "video" && (
            <a href={video} target="_blank" rel="noopener noreferrer" className="lula-btn lula-btn-quiet">
              Open the video call
            </a>
          )}
        </div>
      ) : (
        <form method="post"
          className="mt-6 max-w-3xl space-y-6"
          onSubmit={async (e) => {
            e.preventDefault();
            let text = "";
            const ok = await run(async () => {
              const r = await finishSession(s.id, { stopped: forgot ? stopped : null, kids: kids.map(({ id, came, went, did }) => ({ id, came, went, did })) });
              if (r.success) text = !r.data.minutes ? "Saved. Nobody came, so no time was counted." : r.data.waiting ? `Saved. ${hoursText(r.data.minutes)} is a lot longer than planned, so Forever Forward checks it first.` : `Nice work. ${hoursText(r.data.minutes)} added to your hours, and their family has your note.`;
              return r;
            });
            if (ok) onDone(text);
          }}
        >
          {kids.map((k, i) => (
            <fieldset key={k.id} className="space-y-4 rounded-xl bg-[var(--deep)] p-5">
              <legend className="sr-only">{k.name}</legend>
              <label className="flex items-center gap-3 text-lg font-bold">
                <input type="checkbox" className="h-6 w-6 accent-[#FFC93C]" checked={k.came} onChange={(e) => set(i, { came: e.target.checked })} />
                {k.name} was here
              </label>
              {k.came && (
                <>
                  <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={`How it went for ${k.name}`}>
                    {WENT.map((w) => (
                      <label key={w.n} className={cn("flex min-h-12 cursor-pointer items-center gap-2 rounded-xl px-4 font-semibold", k.went === w.n ? "bg-white text-[var(--ink)]" : "bg-[var(--panel)]")}>
                        <input type="radio" name={`went-${k.id}`} required checked={k.went === w.n} onChange={() => set(i, { went: w.n })} className="h-5 w-5 accent-[#0F1E45]" />
                        {w.name}
                      </label>
                    ))}
                  </div>
                  <label className="block font-semibold">
                    What you worked on, and one thing to try at home. Their parent reads this.
                    <textarea required minLength={10} maxLength={1000} rows={3} value={k.did} onChange={(e) => set(i, { did: e.target.value })} className={box} />
                  </label>
                </>
              )}
            </fieldset>
          ))}
          <div>
            <label className="flex items-center gap-3 font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-[#FFC93C]" checked={forgot} onChange={(e) => setForgot(e.target.checked)} />
              We stopped a while ago
            </label>
            {forgot && (
              <label className="mt-3 block max-w-xs font-semibold">
                What time did you stop?
                <input type="time" required value={stopped} onChange={(e) => setStopped(e.target.value)} className={box} />
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button type="submit" className="lula-btn" disabled={busy}>
              {busy ? "Saving…" : "Save and stop the clock"}
            </button>
            <button type="button" className={link} onClick={() => setFinishing(false)}>
              Keep going
            </button>
          </div>
          {note}
        </form>
      )}
    </section>
  );
}

const planText = (p: SessionPlan) =>
  [`By the end: ${p.aim}`, `Warm up: ${p.warm_up}`, ...p.work.map((w) => `${w.minutes} min: ${w.what}`), `Practice:\n${p.practice.map((q, i) => `${i + 1}. ${q.ask} (${q.answer})`).join("\n")}`, `Last check: ${p.last_check.ask} (${p.last_check.answer})`].join("\n\n").slice(0, 3000);

function Planned({ s, canStart }: { s: Session; canStart: boolean }) {
  const { busy, run, note } = useRun();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState(s.plan);
  return (
    <li className={card}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-extrabold">{who(s)}</h3>
          <p className="mt-0.5 text-lg">{whenText(s.startsAt)}</p>
          <p className="text-[var(--soft)]">
            {bucket(s.bucket).name}, {hoursText(s.planned)}, {PLACE[s.place].toLowerCase()}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {canStart && (
            <button type="button" className="lula-btn" disabled={busy} onClick={() => run(() => startSession(s.id))}>
              Start
            </button>
          )}
          <button type="button" className={link} aria-expanded={open} onClick={() => setOpen(!open)}>
            {s.plan ? "Your plan" : "Add a plan"}
          </button>
          <button
            type="button"
            className={link}
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Cancel ${whenText(s.startsAt)} with ${who(s)}? We'll tell their family.`)) void run(() => cancelSession(s.id));
            }}
          >
            Cancel
          </button>
        </div>
      </div>
      {open && (
        <div className="mt-5 max-w-3xl">
          <label className="block font-semibold">
            Your plan
            <textarea rows={plan.length > 300 ? 14 : 6} maxLength={3000} value={plan} onChange={(e) => setPlan(e.target.value)} className={box} />
          </label>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="lula-btn" disabled={busy} onClick={() => run(() => savePlan(s.id, plan), "Saved.")}>
              Save
            </button>
            <button
              type="button"
              className="lula-btn lula-btn-quiet"
              disabled={busy}
              onClick={() => {
                if (plan.trim() && !window.confirm("Replace what's here with a new draft?")) return;
                void run(async () => {
                  const r = await draftSessionPlan(s.id);
                  if (r.success) setPlan(planText(r.data));
                  return r;
                }, "Here's a draft. Check it, change it, then save.");
              }}
            >
              {busy ? "Working…" : "Draft one for me"}
            </button>
          </div>
          <p className="mt-3 text-[var(--soft)]">The draft starts from their goal, their last sessions and what they got wrong. AI never gets their name.</p>
        </div>
      )}
      {note}
    </li>
  );
}

function FirstSteps({ d, courses }: { d: Teaching | null; courses: number }) {
  const steps: [boolean, string, string, string][] = [
    [!!d && d.status !== "draft", "Set up your page and send it in", "Forever Forward reads it and runs your background check.", "/lula/studio/me"],
    [d?.status === "approved", "Get approved", "We'll email you. Then the rest opens up.", ""],
    [!!d?.places.length, "Get your meeting spot", "We set up your video link or a place in person. Write to hello@4everforward.net if it's missing.", ""],
    [!!d?.students.some((s) => s.status === "active"), "Get your first student", "Invite a family, or offer to tutor a kid in your class.", "/lula/studio/students"],
    [!!d && d.allTime.minutes > 0, "Finish your first session", "Plan one, press Start, and your hours add up on their own.", ""],
    [courses > 0, "Make your first lesson", "Write it once. AI makes the story, picture and step versions.", "/lula/studio/lessons"],
  ];
  if (steps.every(([ok]) => ok)) return null;
  const next = steps.findIndex(([ok]) => !ok);
  return (
    <section className={card}>
      <h2 className="text-2xl font-extrabold">Getting started</h2>
      <ol className="mt-4 space-y-3">
        {steps.map(([ok, name, more, href], i) => (
          <li key={name} className="flex gap-3.5">
            <span aria-hidden className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold", ok ? "bg-[#45F0A0] text-[var(--ink)]" : i === next ? "bg-[var(--gold)] text-[var(--ink)]" : "bg-[var(--deep)]")}>
              {ok ? "✓" : i + 1}
            </span>
            <span className="leading-snug">
              {href && !ok ? (
                <Link href={href} className="text-lg font-bold underline underline-offset-4">
                  {name}
                </Link>
              ) : (
                <span className={cn("text-lg font-bold", ok && "text-[var(--soft)]")}>{name}</span>
              )}
              {ok && <span className="sr-only"> (done)</span>}
              {i === next && <span className="block text-[var(--soft)]">{more}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Today({ d, courses }: { d: Teaching | null; courses: number }) {
  const [form, setForm] = useState<{ mode: Mode; from?: Session } | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const skip = useRun();
  const close = (text?: string) => (setForm(null), setSaid(text ?? null));
  const today = new Date().toLocaleDateString("en-US", { timeZone: LA });
  const canTeach = d?.status === "approved" && d.places.length > 0 && d.students.some((s) => s.status === "active");
  const asks = d?.students.filter((s) => s.status === "asked") ?? [];
  const owed = d?.months.filter((m) => !m.choice) ?? [];
  return (
    <div className="space-y-6">
      {said && (
        <p role="status" className="rounded-2xl border-2 border-[#45F0A0] p-5 text-lg font-semibold">
          {said}
        </p>
      )}
      {d?.live && <Live key={d.live.id} s={d.live} link={d.link} onDone={setSaid} />}
      {asks.length > 0 && (
        <Link href="/lula/studio/students" className="block rounded-2xl border-2 border-[var(--gold)] p-5 text-lg font-bold underline-offset-4 hover:underline">
          {asks.length === 1 ? `A parent asked you to tutor ${asks[0].name}.` : `${asks.length} parents asked you to tutor their kids.`} Answer them
        </Link>
      )}
      {owed.map((m) => (
        <Link key={m.id} href="/lula/studio/hours" className="block rounded-2xl border-2 border-[var(--gold)] p-5 text-lg font-bold underline-offset-4 hover:underline">
          You earned {money(m.cents)} for {hoursText(m.minutes)} of tutoring. Take it or give it back
        </Link>
      ))}
      {d?.open.map((s) => (
        <section key={s.id} className="rounded-2xl border-2 border-[var(--gold)] p-5">
          <p className="text-lg">
            <strong>Did this happen?</strong> {who(s)}, {whenText(s.startsAt)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-6">
            <button type="button" className="lula-btn" onClick={() => setForm({ mode: "past", from: s })}>
              Yes, add my time
            </button>
            <button type="button" className={link} disabled={skip.busy} onClick={() => skip.run(() => cancelSession(s.id))}>
              No, take it off
            </button>
          </div>
        </section>
      ))}
      {skip.note}
      {canTeach && !form && (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="lula-btn" onClick={() => (setSaid(null), setForm({ mode: "plan" }))}>
            Plan a session
          </button>
          {!d.live && (
            <button type="button" className="lula-btn lula-btn-quiet" onClick={() => (setSaid(null), setForm({ mode: "now" }))}>
              Start one now
            </button>
          )}
          <button type="button" className="lula-btn lula-btn-quiet" onClick={() => (setSaid(null), setForm({ mode: "past" }))}>
            Add past time
          </button>
        </div>
      )}
      {d && form && <SessionForm key={form.mode + (form.from?.id ?? "")} mode={form.mode} from={form.from} data={d} onClose={close} />}
      <FirstSteps d={d} courses={courses} />
      {d && (d.upcoming.length > 0 || canTeach) && (
        <section className="pt-4">
          <h2 className="lula-shout text-3xl">Coming up</h2>
          {d.upcoming.length ? (
            <ul className="mt-4 space-y-3">
              {d.upcoming.slice(0, 12).map((s) => (
                <Planned key={s.id} s={s} canStart={!d.live && new Date(s.startsAt).toLocaleDateString("en-US", { timeZone: LA }) === today} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-lg text-[var(--soft)]">Nothing planned yet.</p>
          )}
        </section>
      )}
      {d && d.allTime.minutes > 0 && (
        <section className={card}>
          <h2 className="text-2xl font-extrabold">What you&apos;ve done</h2>
          <dl className="mt-4 grid gap-6 sm:grid-cols-3">
            {[
              ["This month", hoursText(d.thisMonth.minutes)],
              ["All time", hoursText(d.allTime.minutes)],
              ["Kids you've tutored", String(d.allTime.kids)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-semibold text-[var(--soft)]">{k}</dt>
                <dd className="lula-shout mt-1 text-3xl">{v}</dd>
              </div>
            ))}
          </dl>
          {d.thanks.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2.5" aria-label="What your students said">
              {d.thanks.map((t, i) => (
                <li key={i} className="rounded-xl bg-[var(--deep)] px-4 py-2.5 text-lg">
                  <strong>{t.kid}:</strong> {t.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
