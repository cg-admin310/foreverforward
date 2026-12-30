"use client";

// A parent or guardian's page: their kids, what's switched on, how they're doing.

import { useState } from "react";
import { addKid, confirmEmail, connectKid, newKidPassword, removeKid, resendConfirm, setGrade, setSwitches, setWeekly, type Family, type FamilyKid } from "@/lib/actions/lula-family";
import { cleanUsername, MAX_KIDS, TALK_FIRST_UNDER } from "@/lib/lula/family";
import { GRADES, gradeName, schoolInfo, schoolOf } from "@/lib/lula/school";
import { useRun } from "@/components/lula/use-run";
import { MOOD_LINE } from "@/lib/lula/planet";
import type { FamilyRewards } from "@/lib/actions/lula-rewards";
import { KidRewards } from "./rewards";
import { KidTutors } from "./tutoring";
import type { FamilyTutoring } from "@/lib/actions/lula-tutoring-family";
import { CourseRecord, GameRecord, SkillRecord } from "@/components/lula/track-record";
import { box, SwitchList, type Switches } from "./fields";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-8";
const link = "min-h-11 font-semibold underline underline-offset-4";

function Confirm({ email, token }: { email: string; token: string | null }) {
  const { busy, run, note } = useRun();
  return (
    <section className={card}>
      <h2 className="text-2xl font-extrabold">{token ? "Confirm your email" : "Check your email"}</h2>
      <p className="mt-2 text-lg leading-relaxed text-[var(--soft)]">{token ? `Is ${email} yours?` : `We sent a link to ${email}. Open it on this device to go on. You can add your kid right after.`}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {token && (
          <button type="button" className="lula-btn" disabled={busy} onClick={async () => { if (await run(() => confirmEmail(token))) window.history.replaceState(null, "", "/lula/family"); }}>
            Yes, confirm it
          </button>
        )}
        <button type="button" className={link} disabled={busy} onClick={() => run(resendConfirm, "Sent. Give it a minute, and check your spam folder.")}>
          Send a new link
        </button>
      </div>
      {note}
    </section>
  );
}

const START: Switches = { games: true, friends: false, voice: false };
const ageFrom = (d: string) => (Date.now() - Date.parse(d)) / 31_556_952_000;
/** Old enough for friends and voice? Only for showing the switches; the server decides. */
function teenish(d: string) {
  const age = ageFrom(d);
  return age >= 13 && age < 18;
}
function GradePick({ value, onChange, disabled }: { value: number | ""; onChange: (g: number) => void; disabled?: boolean }) {
  return (
    <select required value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className={box}>
      <option value="" disabled>
        Pick a grade
      </option>
      {GRADES.map((g) => (
        <option key={g.grade} value={g.grade}>
          {g.name}
        </option>
      ))}
    </select>
  );
}
function AddKid({ checked, first }: { checked: boolean; first: boolean }) {
  const [open, setOpen] = useState(first);
  const [birthDate, setBirthDate] = useState("");
  const [grade, setGrade] = useState<number | "">("");
  const young = grade !== "" && schoolOf(grade) === "elementary";
  const [username, setUsername] = useState("");
  const [s, setS] = useState<Switches>(START);
  const { busy, run, note } = useRun();
  if (!open)
    return (
      <div>
        <button type="button" className="lula-btn" onClick={() => setOpen(true)}>
          Add a kid
        </button>
        {note}
      </div>
    );
  return (
    <form
      className={card}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (await run(() => addKid({ name: f.get("name"), birthDate, grade, username, password: f.get("password"), switches: s, agree: f.get("agree") === "on" }), !checked && ageFrom(birthDate) < TALK_FIRST_UNDER ? "Added. Their account opens after we talk with you." : `Done. They can sign in as ${username}.`)) {
          setOpen(false);
          setBirthDate("");
          setGrade("");
          setUsername("");
          setS(START);
        }
      }}
    >
      <h2 className="text-2xl font-extrabold">{first ? "Add your kid" : "Add another kid"}</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <label className="font-semibold">
          First name or nickname
          <input name="name" required minLength={2} maxLength={40} autoComplete="off" className={box} />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">For you, us and their classes. Other players never see it.</span>
        </label>
        <label className="font-semibold">
          Date of birth
          <input type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} autoComplete="off" className={box} />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">Kindergarten through age 17. {birthDate && ageFrom(birthDate) < TALK_FIRST_UNDER && !checked ? "Under 13, their account opens after we talk with you." : ""}</span>
        </label>
        <label className="font-semibold sm:col-span-2">
          Grade
          <GradePick value={grade} onChange={setGrade} />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">{grade === "" ? "This puts them with kids their age, and with those courses and educators." : `They'll be in ${schoolInfo(schoolOf(grade)).name.toLowerCase()}.`}</span>
        </label>
        <label className="font-semibold">
          Sign-in name
          <input required minLength={4} maxLength={20} value={username} onChange={(e) => setUsername(cleanUsername(e.target.value))} autoComplete="off" autoCapitalize="none" spellCheck={false} className={box} />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">4 to 20 letters and numbers. Not their full name.</span>
        </label>
        <label className="font-semibold">
          Their password
          <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={box} />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">At least 8 characters. You can change it any time.</span>
        </label>
      </div>
      {young ? (
        <p className="mt-7 text-lg leading-relaxed text-[var(--soft)]">Elementary kids play in LULA Littles, a side made just for them. There are no rooms, no voice and no arcade there, so there&apos;s nothing to switch on.</p>
      ) : (
        <>
      <h3 className="mt-7 text-xl font-extrabold">What can they do?</h3>
      <SwitchList value={s} onChange={setS} teen={!birthDate || teenish(birthDate)} checked={checked} busy={busy} />
        </>
      )}
      <label className="mt-6 flex items-start gap-3 leading-snug">
        <input name="agree" type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[#FFC93C]" />
        <span>I give my permission for this account{young ? "" : " and for what I switched on above"}. I can change it or delete the account any time.</span>
      </label>
      {note}
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <button type="submit" className="lula-btn" disabled={busy}>
          {busy ? "Adding…" : "Add them"}
        </button>
        {!first && (
          <button type="button" className={link} onClick={() => setOpen(false)}>
            Never mind
          </button>
        )}
      </div>
    </form>
  );
}

const when = (at: string) => {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};
const SHOW = 6;
function Feed({ k }: { k: FamilyKid }) {
  const [all, setAll] = useState(false);
  return (
    <div>
      <h3 className="text-xl font-extrabold">What they&apos;ve been up to</h3>
      {k.activity.length ? (
        <ul className="mt-2 divide-y divide-[var(--line)]">
          {(all ? k.activity : k.activity.slice(0, SHOW)).map((a, i) => (
            <li key={i} className="flex justify-between gap-4 py-2.5 leading-snug">
              <span>{a.line}</span>
              <span className="shrink-0 text-[var(--soft)]" suppressHydrationWarning>
                {when(a.at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-lg text-[var(--soft)]">Nothing yet. When {k.name} signs in and plays, it shows here.</p>
      )}
      {k.activity.length > SHOW && (
        <button type="button" className={link} onClick={() => setAll(!all)}>
          {all ? "Show less" : `Show ${k.activity.length - SHOW} more`}
        </button>
      )}
    </div>
  );
}

const STATUS = { review: "waiting for us to play it", approved: "in the arcade", changes: "sent back with a note" };
function Kid({ k, checked, tutoring, rewards }: { k: FamilyKid; checked: boolean; tutoring: FamilyTutoring | null; rewards: FamilyRewards | null }) {
  const { busy, run, note } = useRun();
  const [password, setPassword] = useState<string | null>(null);
  // What they just tapped, shown right away while it saves.
  const [tapped, setTapped] = useState<Switches | null>(null);
  const change = async (s: Switches) => {
    setTapped(s);
    if (!(await run(() => setSwitches(k.id, s), "Saved."))) setTapped(null);
  };
  const most = Math.max(1, ...k.points.map((p) => p.n));
  return (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="lula-shout text-3xl">{k.name}</h2>
        <p className="font-semibold text-[var(--soft)]">
          {gradeName(k.grade)}, {schoolInfo(k.school).name.toLowerCase()}. {k.username ? `Signs in as ${k.username}` : "Signs in with their own email"}
        </p>
      </div>
      {k.waiting && <p className="mt-4 rounded-xl border-2 border-[var(--gold)] p-4 font-semibold">{k.name} is under 13, so their account opens after we talk with you.</p>}
      {!k.waiting && !k.started && k.username && (
        <p className="mt-4 rounded-xl border-2 border-[#45F0A0] p-4 text-lg">
          <strong>{k.name} is approved.</strong> They sign in at <strong>4everforward.net/lula/sign-in</strong> as <strong>{k.username}</strong>, with the password you picked. First they make their player and their SOLO, a robot buddy.
        </p>
      )}
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="text-xl font-extrabold">How they&apos;re doing</h3>
          <p className="mt-1 text-lg">
            {k.school === "elementary" ? `${k.points.reduce((n, x) => n + x.n, 0)} points so far` : `Level ${k.level}, ${k.jobs} of 10 fix-it jobs done`}
          </p>
          <p className="mt-1 text-[var(--soft)]">{MOOD_LINE[k.record.planet]}</p>
          <dl className="mt-4 space-y-2.5">
            {k.points.map((p) => (
              <div key={p.name} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3">
                <dt className="font-semibold">{p.name}</dt>
                <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-[var(--deep)]">
                  <span className="block h-full rounded-full" style={{ width: `${(100 * p.n) / most}%`, background: p.color }} />
                </dd>
                <dd className="text-right font-bold tabular-nums">{p.n}</dd>
              </div>
            ))}
          </dl>
          {k.games.map((g, i) => (
            <p key={i} className="mt-3">
              <strong>Made {g.title}:</strong> {STATUS[g.status]}
            </p>
          ))}
        </div>
        <Feed k={k} />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-xl font-extrabold">Courses</h3>
          <CourseRecord courses={k.record.courses} empty={`${k.name} hasn't started a course yet.`} />
        </div>
        <div>
          <h3 className="mb-1 text-xl font-extrabold">Learning games</h3>
          <GameRecord games={k.record.games} empty={`${k.name} hasn't finished a learning game yet.`} />
        </div>
        <SkillRecord skills={k.record.skills} />
      </div>
      {tutoring?.kids[k.id] && <KidTutors kid={k} data={tutoring} />}
      {rewards && <KidRewards kid={k} data={rewards} />}
      {k.notes.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xl font-extrabold">Notes from educators</h3>
          <ul className="mt-3 space-y-3">
            {k.notes.slice(0, 5).map((n, i) => (
              <li key={i} className="rounded-xl bg-[var(--deep)] p-4">
                <p className="whitespace-pre-line text-lg leading-relaxed">{n.body}</p>
                <p className="mt-2 font-semibold text-[var(--soft)]">
                  {n.from}, {when(n.at)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {k.school !== "elementary" && (
          <div>
            <h3 className="text-xl font-extrabold">What&apos;s switched on</h3>
            <SwitchList value={tapped ?? k.switches} teen={k.teen} checked={checked} busy={busy} onChange={change} />
          </div>
        )}
        <label className="block font-semibold">
          <span className="text-xl font-extrabold">Their grade</span>
          <GradePick
            value={k.grade}
            disabled={busy}
            onChange={(g) => {
              const to = schoolOf(g);
              if (to !== k.school && !window.confirm(`Move ${k.name} to ${schoolInfo(to).name.toLowerCase()}? They'll switch to its classes and educators. Their points stay.`)) return;
              void run(() => setGrade(k.id, g), "Saved.");
            }}
          />
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">Change it when they move up.</span>
        </label>
      </div>
      {note}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--line)] pt-4">
        {k.username && password === null && (
          <button type="button" className={link} onClick={() => setPassword("")}>
            New password
          </button>
        )}
        {password !== null && (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run(() => newKidPassword(k.id, password), "Password changed.")) setPassword(null);
            }}
          >
            <label className="font-semibold">
              New password for {k.name}
              <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={box} />
            </label>
            <button type="submit" className="lula-btn" disabled={busy}>
              Save
            </button>
          </form>
        )}
        <button
          type="button"
          className={`${link} text-[#FFB3A1]`}
          disabled={busy}
          onClick={() => {
            const ask = k.username ? `Delete ${k.name}'s account? Their points, looks and games are deleted too. This can't be undone.` : `Take ${k.name} off your account? They keep their login, and lose classes, friends and voice.`;
            if (window.confirm(ask)) void run(() => removeKid(k.id));
          }}
        >
          {k.username ? "Delete this account" : "Take them off my account"}
        </button>
      </div>
    </section>
  );
}

export function FamilyHome({ family, token, tutoring, rewards }: { family: Family; token: string | null; tutoring: FamilyTutoring | null; rewards: FamilyRewards | null }) {
  const { busy, run, note } = useRun();
  const [asked, setAsked] = useState<Record<string, number>>({});
  if (!family.verified) return <Confirm email={family.email} token={token} />;
  return (
    <div className="space-y-6">
      {!family.checked && family.kids.length > 0 && (
        <p className="rounded-2xl border-2 border-[var(--gold)] p-5 text-lg leading-relaxed">
          <strong>We&apos;ll reach out to talk with you.</strong>{" It's one short conversation, so we know it's really you."} Classes with educators, meeting friends, voice, and accounts for kids under 13 start after that.
        </p>
      )}
      {family.asking.map((a) => (
        <section key={a.id} className={card}>
          <h2 className="text-2xl font-extrabold">{a.name} listed you as their parent or guardian</h2>
          <p className="mt-2 text-lg text-[var(--soft)]">Add them and you give your permission for their LULA account. Friends, voice and sending in games start switched off.</p>
          <label className="mt-4 block max-w-xs font-semibold">
            Their grade
            <GradePick value={asked[a.id] ?? ""} onChange={(g) => setAsked({ ...asked, [a.id]: g })} />
          </label>
          <button type="button" className="lula-btn mt-5" disabled={busy || asked[a.id] === undefined} onClick={() => run(() => connectKid(a.id, asked[a.id]))}>
            Yes, add {a.name}
          </button>
          <p className="mt-3 text-[var(--soft)]">Not your kid? Leave it, or write to hello@4everforward.net.</p>
        </section>
      ))}
      {note}
      {family.kids.map((k) => (
        <Kid key={k.id} k={k} checked={family.checked} tutoring={tutoring} rewards={rewards} />
      ))}
      {family.kids.length < MAX_KIDS && <AddKid checked={family.checked} first={!family.kids.length && !family.asking.length} />}
      {family.kids.length > 0 && (
        <label className="flex items-center gap-3 text-lg font-semibold">
          <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#FFC93C]" checked={family.weekly} disabled={busy} onChange={(e) => run(() => setWeekly(e.target.checked), "Saved.")} />
          Email me each Sunday with what they did
        </label>
      )}
    </div>
  );
}
