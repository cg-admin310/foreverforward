"use client";

// One kid on a grown-up's page, in tabs: home, learning, rewards,
// safety, grown-ups and settings.

import { Stars, Week } from "@/components/lula/levels";
import { PAID_TIMES, STAR_BONUS, STARS } from "@/lib/lula/level";
import { useState } from "react";
import { DAILY_MAX, START_POINTS } from "@/lib/lula/wallet";
import { endKidFriend, newKidPassword, removeKid, setGrade, setListen, setSwitches, type FamilyKid } from "@/lib/actions/lula-family";
import type { FamilyRewards } from "@/lib/actions/lula-rewards";
import type { FamilyTutoring } from "@/lib/actions/lula-tutoring-family";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { countPlants, GROWS, MOOD_LINE, quietest } from "@/lib/lula/planet";
import { gradeName, schoolInfo, schoolOf } from "@/lib/lula/school";
import { useRun } from "@/components/lula/use-run";
import { LearningReport } from "@/components/lula/learning-report";
import { CourseRecord, GameRecord, SkillRecord } from "@/components/lula/track-record";
import { cn } from "@/lib/utils";
import { KidAdults } from "./adults";
import { box, GradePick, link, LISTEN, SwitchList, type Switches } from "./fields";
import type { Open } from "@/lib/lula/open-names";
import { KidRewards } from "./rewards";
import { KidTracks, TracksNow } from "./tracks";
import { KidTutors } from "./tutoring";

export type Tab = "home" | "learning" | "rewards" | "safety" | "adults" | "settings";
const TABS: { id: Tab; name: string; /** Only for a parent or guardian who can change things. */ parent?: boolean }[] = [
  { id: "home", name: "Home" },
  { id: "learning", name: "Learning" },
  { id: "rewards", name: "Rewards", parent: true },
  { id: "safety", name: "Safety", parent: true },
  { id: "adults", name: "Grown-ups" },
  { id: "settings", name: "Settings", parent: true },
];

/** Something small to do together, for the subject that's grown the least. */
const TOGETHER: Record<BucketId, string> = {
  math: "Next time you're out, hand them the receipt and let them work out the tip.",
  words: "Ask for a story in three parts: how it starts, what goes wrong, how it ends.",
  science: "Pick one thing at home, like the fridge. Both guess how it works, then look it up.",
  talk: "Ask what they'd say to somebody new at school. Then trade places.",
  mind: "Tell them one thing that felt hard today and what you did about it. Then ask for theirs.",
};

const when = (at: string) => {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};
const SHOW = 6;
function Feed({ k }: { k: FamilyKid }) {
  const [all, setAll] = useState(false);
  const [now] = useState(() => Date.now());
  const week = k.activity.filter((a) => now - Date.parse(a.at) < 7 * 86_400_000).length;
  return (
    <div>
      <h3 className="text-xl font-extrabold">What they&apos;ve been up to</h3>
      {k.activity.length > 0 && (
        <p className="mt-1 text-[var(--soft)]" suppressHydrationWarning>
          {week === 0 ? "Nothing this week." : `${week}${week === 60 ? " or more" : ""} ${week === 1 ? "thing" : "things"} this week.`}
        </p>
      )}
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
/** What their points mean, for a parent who has a minute. */
function LevelCard({ k }: { k: FamilyKid }) {
  const at = k.standing, days = at.week.filter(Boolean).length, left = STARS - at.stars;
  return (
    <section aria-label="Level and stars" className="grid gap-x-10 gap-y-6 rounded-xl bg-[var(--deep)] p-5 md:grid-cols-2">
      <div>
        <h3 className="text-xl font-extrabold">Level {at.level}: {at.stage}</h3>
        <div className="mt-2 h-4 overflow-hidden rounded-full bg-[var(--panel)]" aria-hidden>
          <span className="block h-full bg-[var(--gold)]" style={{ width: `${(100 * at.into) / at.need}%` }} />
        </div>
        <p className="mt-2 text-lg">{(at.need - at.into).toLocaleString("en-US")} points to level {at.level + 1}.{at.gift && ` Their next planet gift, at level ${at.gift.level}: ${at.gift.name.toLowerCase()}.`}</p>
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold underline underline-offset-4">How points and levels work</summary>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Finishing something that teaches earns points, up to {DAILY_MAX} a day. Tutoring, classes and book reports are on top of that.</li>
            <li>Every point earned fills the level. Spending never lowers it.</li>
            <li>Three different activities in a day earns three stars and {STAR_BONUS} extra points.</li>
            <li>The same activity pays {PAID_TIMES} times a day, so they try new things.</li>
            <li>They start with {START_POINTS} points as a gift. A missed day takes nothing away, and nobody can buy points.</li>
            <li>Levels show how much they do. Checks and tracks, in Learning, show how well it&apos;s going.</li>
          </ul>
        </details>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-4">
          <h3 className="text-xl font-extrabold">Today</h3>
          <Stars n={at.stars} />
        </div>
        <p className="mb-4 mt-2 text-lg">{left <= 0 ? `${k.name} got all three stars today. Ask which one was the best.` : at.stars ? `${left} more ${left === 1 ? "star" : "stars"} to go. A different book, game or lesson lights the next one.` : "No stars yet today. One book, game or lesson lights the first."}</p>
        <Week week={at.week} now={at.now} />
        <p className="mt-3 text-[var(--soft)]">Learned on {days} {days === 1 ? "day" : "days"} this week.</p>
      </div>
    </section>
  );
}
function Home({ k }: { k: FamilyKid }) {
  const total = k.points.reduce((n, x) => n + x.n, 0);
  const most = Math.max(1, ...k.points.map((p) => p.n));
  const quiet = quietest(k.planet.points, BUCKETS.map((b) => b.id));
  return (
    <>
      <section aria-labelledby="now" className="mb-8">
        <h3 id="now" className="text-xl font-extrabold">Daily tracks</h3>
        <div className="mt-1"><TracksNow k={k} /></div>
      </section>
      <LevelCard k={k} />
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="text-xl font-extrabold">Their planet</h3>
          <p className="mt-1 text-lg">{MOOD_LINE[k.record.planet]}</p>
          <p className="mt-1 text-[var(--soft)]">
            Each subject grows something on it{k.school === "elementary" ? "" : `. ${k.jobs} of 10 fix-it jobs done`}.
          </p>
          <dl className="mt-4 space-y-3">
            {BUCKETS.map((b, i) => {
              const n = countPlants(k.planet.points[b.id]);
              return (
                <div key={b.id} className="grid grid-cols-[4.5rem_1fr_7rem] items-center gap-3">
                  <dt className="font-semibold">{b.name}</dt>
                  <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-[var(--deep)]">
                    <span className="block h-full rounded-full" style={{ width: `${(100 * k.points[i].n) / most}%`, background: b.color }} />
                  </dd>
                  <dd className="text-right font-bold">{n ? `${n} ${n === 1 ? GROWS[b.id].one : GROWS[b.id].many}` : <span className="font-normal text-[var(--soft)]">no {GROWS[b.id].many}</span>}</dd>
                </div>
              );
            })}
          </dl>
          {k.games.map((g, i) => (
            <p key={i} className="mt-3">
              <strong>Made {g.title}:</strong> {STATUS[g.status]}
            </p>
          ))}
        </div>
        <Feed k={k} />
      </div>
      <div className="mt-8 rounded-xl bg-[var(--deep)] p-5">
        <h3 className="text-xl font-extrabold">Try this together</h3>
        <p className="mt-1 text-lg leading-relaxed">{TOGETHER[quiet]}</p>
        <p className="mt-1 text-[var(--soft)]">{total ? `${BUCKETS.find((b) => b.id === quiet)!.name} is the quietest part of ${k.name}'s planet right now.` : "It takes five minutes, and it counts even off the screen."}</p>
      </div>
      {k.notes.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xl font-extrabold">Notes from educators</h3>
          <ul className="mt-3 space-y-3">
            {k.notes.slice(0, 5).map((n, i) => (
              <li key={i} className="rounded-xl bg-[var(--deep)] p-4">
                <p className="whitespace-pre-line text-lg leading-relaxed">{n.body}</p>
                <p className="mt-2 font-semibold text-[var(--soft)]" suppressHydrationWarning>
                  {n.from}, {when(n.at)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function Learning({ k, tutoring }: { k: FamilyKid; tutoring: FamilyTutoring | null }) {
  return (
    <>
      <KidTracks k={k} />
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-xl font-extrabold">Courses</h3>
          <CourseRecord courses={k.record.courses} empty={`${k.name} hasn't started a course yet.`} />
        </div>
        <div>
          <h3 className="mb-1 text-xl font-extrabold">Learning games</h3>
          <GameRecord games={k.record.games} empty={`${k.name} hasn't finished a learning game yet.`} />
        </div>
        <LearningReport record={k.record} />
        <SkillRecord skills={k.record.skills} />
      </div>
      {k.role !== "see" && tutoring?.kids[k.id] && <KidTutors kid={k} data={tutoring} />}
    </>
  );
}

function Safety({ k, on }: { k: FamilyKid; on: Open }) {
  const { busy, run, note } = useRun();
  // What they just tapped, shown right away while it saves.
  const [tapped, setTapped] = useState<Switches | null>(null);
  const change = async (s: Switches) => {
    setTapped(s);
    if (!(await run(() => setSwitches(k.id, s), "Saved."))) setTapped(null);
  };
  const [ears, setEars] = useState<boolean | null>(null);
  const hear = async (v: boolean) => {
    setEars(v);
    if (!(await run(() => setListen(k.id, v), "Saved."))) setEars(null);
  };
  const ear = (
    <label className="mt-6 flex items-start gap-4">
      <input type="checkbox" className="mt-1 h-7 w-7 shrink-0 accent-[#45F0A0]" checked={ears ?? k.listen} disabled={busy} onChange={(e) => void hear(e.target.checked)} />
      <span>
        <strong className="block">{LISTEN.name}</strong>
        <span className="text-[var(--soft)]">{LISTEN.about}</span>
      </span>
    </label>
  );
  if (k.school === "elementary" && !k.deck)
    return (
      <div className="max-w-2xl text-lg leading-relaxed">
        <p>{k.name} plays in LULA Littles. There&apos;s no typing, no voice chat and nobody to meet there. Other players never see {k.name}&apos;s real name.</p>
        {ear}
        {note}
      </div>
    );
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-xl font-extrabold">What&apos;s switched on</h3>
        <SwitchList value={tapped ?? k.switches} teen={k.teen} deck={k.deck} checked={k.talked} open={on} busy={busy} onChange={change} />
        {(k.grade >= 9 || k.deck) && ear}
        {note}
      </div>
      <div>
        {(k.teen || k.deck) && (
          <>
            <h3 className="text-xl font-extrabold">Their friends here</h3>
            {k.friends.length ? (
              <ul className="mt-1 divide-y divide-[var(--line)]">
                {k.friends.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-4">
                    <span className="text-lg">{f.name}</span>
                    <button
                      type="button"
                      className={link}
                      disabled={busy}
                      onClick={() => window.confirm(`Remove ${f.name}? They and ${k.name} won't be able to ${k.deck ? "" : "message or talk, or "}be friends here again.`) && void run(() => endKidFriend(k.id, f.id), "Removed.")}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-lg text-[var(--soft)]">Nobody yet. Player names show here when {k.name} makes a friend.</p>
            )}
          </>
        )}
        <h3 className={cn("text-xl font-extrabold", (k.teen || k.deck) && "mt-8")}>Good to know</h3>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-lg leading-snug marker:text-[var(--gold)]">
          <li>Other players see a made-up name, never a real one.</li>
          {k.teen && <li>You see who their friends are, not what they type. Staff read messages only when somebody reports a problem.</li>}
          {k.deck && <li>Friends here send set phrases like &quot;Good game&quot;. They can&apos;t type or talk to each other.</li>}
          {k.deck && <li>Everybody in the room is in 3rd to 5th grade, and their own parent said yes. The middle and high school side can&apos;t get in.</li>}
          {(k.teen || k.deck) && <li>If {k.name} reports a problem, we email you.</li>}
        </ul>
      </div>
    </div>
  );
}

function Settings({ k }: { k: FamilyKid }) {
  const { busy, run, note } = useRun();
  const [password, setPassword] = useState("");
  const own = k.role === "own";
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-xl font-extrabold">Signing in</h3>
        {k.username ? (
          <>
            <p className="mt-1 text-lg leading-relaxed">
              {k.name} signs in at <strong>4everforward.net/lula/sign-in</strong> as <strong>{k.username}</strong>.
            </p>
            <form method="post"
              className="mt-4 max-w-md"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run(() => newKidPassword(k.id, password), "Password changed.")) setPassword("");
              }}
            >
              <label className="block font-semibold">
                New password for {k.name}
                <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={box} />
                <span className="mt-1 block text-sm font-normal text-[var(--soft)]">At least 8 characters. Forgot the old one? Just set a new one.</span>
              </label>
              <button type="submit" className="lula-btn lula-btn-quiet mt-4" disabled={busy || password.length < 8}>
                Change it
              </button>
            </form>
          </>
        ) : (
          <p className="mt-1 text-lg">{k.name} signs in with their own email, and can reset their own password.</p>
        )}
      </div>
      {own && (
        <div>
          <label className="block max-w-md font-semibold">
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
          <button
            type="button"
            className={`${link} mt-8 text-[#FFB3A1]`}
            disabled={busy}
            onClick={() => {
              const ask = k.username ? `Delete ${k.name}'s account? Their points, looks and games are deleted too. This can't be undone.` : `Take ${k.name} off your account? They keep their login, and lose classes, friends and voice.`;
              if (window.confirm(ask)) void run(() => removeKid(k.id));
            }}
          >
            {k.username ? "Delete this account" : "Take them off my account"}
          </button>
        </div>
      )}
      {note}
    </div>
  );
}

export function Kid({ k, on, others, tab, setTab, tutoring, rewards }: { k: FamilyKid; /** What LULA itself has open. */ on: Open; others: FamilyKid[]; tab: Tab; setTab: (t: Tab) => void; tutoring: FamilyTutoring | null; rewards: FamilyRewards | null }) {
  const tabs = TABS.filter((t) => (!t.parent || k.role !== "see") && (t.id !== "rewards" || rewards));
  const open = tabs.some((t) => t.id === tab) ? tab : "home";
  return (
    <section aria-label={k.name} className="overflow-hidden rounded-2xl bg-[var(--panel)]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 pt-5 sm:px-8 sm:pt-7">
        <h2 className="lula-shout text-3xl sm:text-4xl">{k.name}</h2>
        <p className="font-semibold text-[var(--soft)]">
          {gradeName(k.grade)}, {schoolInfo(k.school).name.toLowerCase()}
          {k.from && `. Shared by ${k.from}`}
        </p>
      </div>
      <nav aria-label={`${k.name}'s pages`} className="mt-4 grid grid-cols-3 gap-1 border-b border-[var(--line)] px-3 sm:flex sm:px-6">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-current={t.id === open ? "page" : undefined} onClick={() => setTab(t.id)} className={cn("min-h-12 whitespace-nowrap border-b-4 px-1 font-bold leading-tight sm:px-4 sm:text-lg", t.id === open ? "border-[var(--gold)] text-white" : "border-transparent text-[var(--soft)] hover:border-[var(--line)] hover:text-white")}>
            {t.name}
          </button>
        ))}
      </nav>
      <div className="p-5 sm:p-8">
        {k.soon && <p className="mb-6 rounded-xl border-2 border-[var(--gold)] p-4 font-semibold">You can follow along now. We&apos;ll reach out to talk with you once. After that you can change things for {k.name} too.</p>}
        {!k.started && k.username && (
          <p className="mb-6 rounded-xl border-2 border-[#45F0A0] p-4 text-lg">
            <strong>{k.name} can start now.</strong> Sign out of your account first. Then they sign in at <strong>4everforward.net/lula/sign-in</strong> as <strong>{k.username}</strong>. First they make their player and their SOLO, a robot buddy.
          </p>
        )}
        {open === "home" && <Home k={k} />}
        {open === "learning" && <Learning k={k} tutoring={tutoring} />}
        {open === "rewards" && rewards && <KidRewards kid={k} data={rewards} open={on} />}
        {open === "safety" && <Safety k={k} on={on} />}
        {open === "adults" && <KidAdults kid={k} others={others} />}
        {open === "settings" && <Settings k={k} />}
      </div>
    </section>
  );
}
