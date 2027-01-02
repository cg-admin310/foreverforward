"use client";

// Tutoring from Forever Forward's side: what needs a look, who's matched, and
// the educator fund.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addMoney, answerCourse, checkSession, matchKid, setRate, setTutor, settleMonth, type FundData, type FundTutor } from "@/lib/actions/lula-fund";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { schoolInfo } from "@/lib/lula/school";
import { dayText, hoursText, LA, money, monthText, whenText } from "@/lib/lula/tutoring-shared";

const card = "rounded-xl border border-[#CBD2E3] bg-white p-5 ff-light";
const pick = "mt-1 block h-10 w-full rounded-md border border-[#CBD2E3] bg-white px-3 text-sm";
const muted = "text-sm text-[var(--ff-muted)]";
type Act = (go: () => Promise<{ success: true } | { success: false; error: string }>, done: string) => Promise<boolean>;
interface Shared {
  d: FundData;
  act: Act;
  busy: boolean;
}

function Section({ id, title, about, children }: { /** So the Home page's waiting list can open this part. */ id?: string; title: string; about?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {about && <p className={`mt-0.5 max-w-2xl ${muted}`}>{about}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function ToCheck({ d, act, busy }: Shared) {
  const [mins, setMins] = useState<Record<string, number>>({});
  if (!d.toCheck.length) return null;
  return (
    <Section id="hours" title="Hours to check" about="Time added by hand, or that ran long. It counts toward pay once you say so.">
      {d.toCheck.map((s) => (
        <div key={s.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-semibold">
                {s.tutor}, {hoursText(s.minutes)}
              </p>
              <p className="text-sm">
                {whenText(s.beganAt ?? s.startsAt)} with {s.kids.filter((k) => k.came).map((k) => k.name).join(", ")}
              </p>
              <p className={muted}>
                {s.why}. Planned for {hoursText(s.planned)}.
              </p>
              {s.kids.find((k) => k.did) && <p className="mt-2 max-w-xl text-sm">{s.kids.find((k) => k.did)!.did}</p>}
            </div>
            {s.tutorId === d.me ? (
              <p className={muted}>Somebody else has to check yours.</p>
            ) : (
              <div className="flex items-end gap-2">
                <label className="text-sm font-medium">
                  Minutes
                  <Input type="number" min={1} max={s.minutes} value={mins[s.id] ?? s.minutes} onChange={(e) => setMins({ ...mins, [s.id]: Number(e.target.value) })} className="mt-1 w-24" />
                </label>
                <Button disabled={busy} onClick={() => act(() => checkSession(s.id, mins[s.id] ?? s.minutes), "Counted.")}>
                  Count it
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => window.confirm("Don't count any of this time?") && act(() => checkSession(s.id, null), "Not counted.")}>
                  Don&apos;t count
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}
    </Section>
  );
}

function Courses({ d, act, busy }: Shared) {
  const [note, setNote] = useState<Record<string, string>>({});
  if (!d.courses.length) return null;
  return (
    <Section id="courses" title="Courses to read" about="Read the lessons and both checks before you open one to kids.">
      {d.courses.map((c) => (
        <div key={c.id} className={card}>
          <Link href={`/network/${c.org}/manage/courses/${c.id}`} className="font-semibold underline underline-offset-4">
            {c.title}
          </Link>
          <p className={muted}>
            {c.by}, {schoolInfo(c.school).name}, sent {c.askedAt}
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Button disabled={busy} onClick={() => act(() => answerCourse(c.id, true, ""), "It's open to kids.")}>
              Open it to kids
            </Button>
            <label className="min-w-60 flex-1 text-sm font-medium">
              Or say what to change
              <Input maxLength={1000} value={note[c.id] ?? ""} onChange={(e) => setNote({ ...note, [c.id]: e.target.value })} className="mt-1" />
            </label>
            <Button variant="outline" disabled={busy || !(note[c.id] ?? "").trim()} onClick={() => act(() => answerCourse(c.id, false, note[c.id]), "Sent back.")}>
              Send back
            </Button>
          </div>
        </div>
      ))}
    </Section>
  );
}

function Months({ d, act, busy }: Shared) {
  const [how, setHow] = useState<Record<string, string>>({});
  const open = d.months.filter((m) => !m.settledAt);
  if (!open.length) return null;
  return (
    <Section id="months" title="Months to finish" about="Pay people the way you normally do, then mark it here. This page doesn't move money.">
      {open.map((m) => (
        <div key={m.id} className={`${card} flex flex-wrap items-end justify-between gap-4`}>
          <div>
            <p className="font-semibold">
              {m.tutor}, {money(m.cents)}
            </p>
            <p className={muted}>
              {monthText(m.month)}, {hoursText(m.minutes)}. {!m.choice ? "They haven't chosen yet." : m.choice === "pay" ? "Wants to be paid." : "Giving it back."}
            </p>
          </div>
          {d.admin && m.choice && m.tutorId !== d.me && (
            <div className="flex items-end gap-2">
              {m.choice === "pay" && (
                <label className="text-sm font-medium">
                  How you paid
                  <Input maxLength={200} placeholder="Check 1042" value={how[m.id] ?? ""} onChange={(e) => setHow({ ...how, [m.id]: e.target.value })} className="mt-1" />
                </label>
              )}
              <Button disabled={busy || (m.choice === "pay" && !(how[m.id] ?? "").trim())} onClick={() => act(() => settleMonth(m.id, how[m.id] ?? ""), m.choice === "pay" ? "Marked paid." : "Recorded. Their receipt is on its way.")}>
                {m.choice === "pay" ? "Mark paid" : "Record the gift"}
              </Button>
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}

function Fund({ d, act, busy }: Shared) {
  const [rate, setR] = useState(d.hourlyCents === null ? "" : String(d.hourlyCents / 100));
  const [m, setM] = useState({ dollars: "", note: "", on: new Date().toLocaleDateString("en-CA", { timeZone: LA }) });
  const left = d.balance - d.promised - d.building;
  function csv() {
    const cell = (v: string | number) => {
      const s = String(v);
      // A leading = + - @ would run as a formula in a spreadsheet.
      return `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
    };
    const rows = [["Tutor", "Month", "Hours", "Amount", "Choice", "Finished on", "How"], ...d.months.map((x) => [x.tutor, x.month.slice(0, 7), (x.minutes / 60).toFixed(2), (x.cents / 100).toFixed(2), x.choice === "pay" ? "Paid" : x.choice === "give" ? "Gave back" : "Not chosen", x.settledAt ? dayText(x.settledAt) : "", x.how])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    a.download = "lula-educator-pay.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <Section title="Educator fund">
      <div className={card}>
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["In the fund", money(d.balance)],
            ["Earned, not finished", money(d.promised)],
            ["Earned since the last close", money(d.building)],
            ["Left after that", money(left)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className={muted}>{k}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        {left < 0 && <p className="mt-4 font-semibold text-[#A3271A]">Tutors have earned more than the fund holds. Add money before you pay the next month.</p>}
        <p className={`mt-4 ${muted}`}>
          {money(d.donated.cents)} from {d.donated.gifts} tutoring gift{d.donated.gifts === 1 ? "" : "s"}, before card fees. {money(d.paid)} paid out and {money(d.given)} given back so far. {hoursText(d.totals.minutes)} of tutoring in {d.totals.sessions} sessions, for {d.totals.kids} kids.
        </p>
        {d.months.length > 0 && (
          <Button variant="outline" className="mt-3" onClick={csv}>
            Download every month
          </Button>
        )}
      </div>
      {d.admin && (
        <div className="grid gap-3 lg:grid-cols-2">
          <form method="post"
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              void act(() => setRate(Number(rate)), "Saved.");
            }}
          >
            <label className="block text-sm font-medium">
              Dollars an hour
              <Input type="number" required min={0} max={500} step="0.01" value={rate} onChange={(e) => setR(e.target.value)} className="mt-1 max-w-40" />
            </label>
            <p className={`mt-1 ${muted}`}>{d.hourlyCents === null ? "Not set yet. Hours still get tracked, and months wait to close until this is in." : "Changing it doesn't change sessions already finished."}</p>
            <Button type="submit" disabled={busy || rate === ""} className="mt-3">
              Save the rate
            </Button>
          </form>
          <form method="post"
            className={card}
            onSubmit={async (e) => {
              e.preventDefault();
              if (await act(() => addMoney({ dollars: Number(m.dollars), note: m.note, on: m.on }), "Added.")) setM({ ...m, dollars: "", note: "" });
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Money put in
                <Input type="number" required step="0.01" value={m.dollars} onChange={(e) => setM({ ...m, dollars: e.target.value })} className="mt-1" />
              </label>
              <label className="text-sm font-medium">
                Date
                <Input type="date" required value={m.on} onChange={(e) => setM({ ...m, on: e.target.value })} className="mt-1" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Where it came from
                <Input required minLength={3} maxLength={200} value={m.note} onChange={(e) => setM({ ...m, note: e.target.value })} className="mt-1" />
              </label>
            </div>
            <Button type="submit" disabled={busy} className="mt-3">
              Add to the fund
            </Button>
            <p className={`mt-2 ${muted}`}>Tutoring gifts on the Donations page are already counted, so don&apos;t add them here. To fix a mistake or take off card fees, enter the amount below zero.</p>
          </form>
        </div>
      )}
      {d.moves.length > 0 && (
        <details className={card}>
          <summary className="cursor-pointer font-medium">Money in</summary>
          <ul className="mt-2 divide-y divide-[#E4E9F4] text-sm">
            {d.moves.map((x) => (
              <li key={x.id} className="flex justify-between gap-4 py-2">
                <span>
                  {x.note} <span className="text-[var(--ff-muted)]">{dayText(`${x.on}T20:00:00Z`)}</span>
                </span>
                <span className="font-semibold tabular-nums">{money(x.cents)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Section>
  );
}

function Match({ d, act, busy }: Shared) {
  const [kid, setKid] = useState("");
  const [tutor, setT] = useState("");
  const [area, setArea] = useState<BucketId>("math");
  const school = d.kids.find((k) => k.id === kid)?.school;
  const can = d.tutors.filter((t) => t.status === "approved" && (!school || t.schools.includes(school)));
  return (
    <Section title="Match a kid with a tutor" about="Their parent gets an email and says yes or no.">
      <form method="post"
        className={`${card} grid items-end gap-3 sm:grid-cols-[1fr_1fr_10rem_auto]`}
        onSubmit={async (e) => {
          e.preventDefault();
          if (await act(() => matchKid(kid, tutor, area), "Asked their parent.")) setKid("");
        }}
      >
        <label className="text-sm font-medium">
          Kid
          <select required value={kid} onChange={(e) => (setKid(e.target.value), setT(""))} className={pick}>
            <option value="">Pick one</option>
            {d.kids.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}, {schoolInfo(k.school).name.toLowerCase()} ({k.parent})
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Tutor
          <select required value={tutor} onChange={(e) => setT(e.target.value)} className={pick}>
            <option value="">{can.length ? "Pick one" : "Nobody teaches that school yet"}</option>
            {can.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.students} student{t.students === 1 ? "" : "s"})
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Subject
          <select value={area} onChange={(e) => setArea(e.target.value as BucketId)} className={pick}>
            {BUCKETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={busy}>
          Ask their parent
        </Button>
      </form>
      {d.asks.length > 0 && (
        <ul className={`${card} divide-y divide-[#E4E9F4] text-sm`}>
          {d.asks.map((a) => (
            <li key={a.id} className="py-2 first:pt-0 last:pb-0">
              <strong>{a.kid}</strong> and {a.tutor}: waiting for {a.status === "asked" ? "the tutor" : "the parent"} since {a.since}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function TutorRow({ t, d, act, busy }: Shared & { t: FundTutor }) {
  const [v, setV] = useState({ hourly: t.hourlyCents === null ? "" : String(t.hourlyCents / 100), link: t.link, place: t.place });
  return (
    <details className={card} open={t.status === "approved" && !t.link && !t.place}>
      <summary className="cursor-pointer">
        <strong>{t.name}</strong>{" "}
        <span className={muted}>
          {t.status === "approved" ? "" : `${t.status}, `}
          {t.students} student{t.students === 1 ? "" : "s"}, {hoursText(t.monthMinutes)} this month, {hoursText(t.allMinutes)} in all, {money(t.yearCents)} this year
        </span>
        {t.status === "approved" && !t.link && !t.place && <span className="ml-2 text-sm font-semibold text-[#A3271A]">Needs a meeting spot</span>}
      </summary>
      <form method="post"
        className="mt-4 grid items-end gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void act(() => setTutor(t.id, { hourly: v.hourly === "" ? null : Number(v.hourly), link: v.link, place: v.place }), "Saved.");
        }}
      >
        <label className="text-sm font-medium">
          Video link for their sessions
          <Input type="url" maxLength={300} value={v.link} onChange={(e) => setV({ ...v, link: e.target.value })} className="mt-1" />
          <span className={`mt-1 block font-normal ${muted}`}>One of our own accounts, with the waiting room on.</span>
        </label>
        <label className="text-sm font-medium">
          Place in person
          <Input maxLength={160} value={v.place} onChange={(e) => setV({ ...v, place: e.target.value })} className="mt-1" />
          <span className={`mt-1 block font-normal ${muted}`}>Families see this address.</span>
        </label>
        {d.admin && t.id !== d.me && (
          <label className="text-sm font-medium">
            Their own rate, dollars an hour
            <Input type="number" min={0} max={500} step="0.01" value={v.hourly} onChange={(e) => setV({ ...v, hourly: e.target.value })} className="mt-1" />
            <span className={`mt-1 block font-normal ${muted}`}>Leave it empty to use the fund&apos;s rate.</span>
          </label>
        )}
        <Button type="submit" disabled={busy} className="justify-self-start">
          Save
        </Button>
      </form>
    </details>
  );
}

export function TutoringDesk({ d }: { d: FundData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const act: Act = async (go, done) => {
    setBusy(true);
    const r = await go().catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
    setBusy(false);
    if (r.success) {
      toast.success(done);
      router.refresh();
    } else toast.error(r.error);
    return r.success;
  };
  const p = { d, act, busy };
  return (
    <div className="space-y-10">
      <div>
        <Link href="/learning-network/lula" className="text-sm font-medium underline underline-offset-4">
          Back to LULA
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">LULA tutoring</h1>
        {!d.ready && <p className="mt-2 font-semibold text-[#A3271A]">Run migration 038 in Supabase to turn this on.</p>}
      </div>
      <ToCheck {...p} />
      <Courses {...p} />
      <Months {...p} />
      <Fund {...p} />
      <Match {...p} />
      <Section title="Tutors">
        {d.tutors.length ? d.tutors.map((t) => <TutorRow key={t.id} t={t} {...p} />) : <p className={muted}>No educators yet.</p>}
      </Section>
    </div>
  );
}
