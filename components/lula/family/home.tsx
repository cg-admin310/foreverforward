"use client";

// A grown-up's page: what's waiting on them, their kids' planets, and one kid at a time.

import Link from "next/link";
import { useRef, useState } from "react";
import { addKid, answerInvite, confirmEmail, connectKid, resendConfirm, setWeekly, type Family } from "@/lib/actions/lula-family";
import type { FamilyRewards } from "@/lib/actions/lula-rewards";
import type { FamilyTutoring } from "@/lib/actions/lula-tutoring-family";
import { cleanUsername, MAX_KIDS, meetSide } from "@/lib/lula/family";
import { schoolInfo, schoolOf } from "@/lib/lula/school";
import { useRun } from "@/components/lula/use-run";
import type { Open } from "@/lib/lula/open-names";
import { box, GradePick, link, LISTEN, SwitchList, type Switches } from "./fields";
import { Kid, type Tab } from "./kid";
import { FamilySky } from "./sky";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-8";

function Confirm({ email, token, invited }: { email: string; token: string | null; invited: boolean }) {
  const { busy, run, note } = useRun();
  return (
    <section className={card}>
      <h2 className="text-2xl font-extrabold">{token ? "Confirm your email" : "Check your email"}</h2>
      <p className="mt-2 text-lg leading-relaxed text-[var(--soft)]">{token ? `Is ${email} yours?` : `We sent a link to ${email}. Open it on this device to go on. ${invited ? "Your invite will be waiting right after." : "You can add your kid right after."}`}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {token && (
          <button type="button" className="lula-btn" disabled={busy} onClick={async () => { if (await run(() => confirmEmail(token))) window.history.replaceState(null, "", invited ? "/lula/family?invited=1" : "/lula/family"); }}>
            Yes, confirm it
          </button>
        )}
        <button type="button" className={link} disabled={busy} onClick={() => run(() => resendConfirm(invited), "Sent. Give it a minute, and check your spam folder.")}>
          Send a new link
        </button>
      </div>
      {note}
    </section>
  );
}

const START: Switches = { games: true, friends: false, messages: false, voice: false };
const ageFrom = (d: string) => (Date.now() - Date.parse(d)) / 31_556_952_000;
/** Old enough for friends and voice? Only for showing the switches; the server decides. */
function teenish(d: string) {
  const age = ageFrom(d);
  return age >= 13 && age < 18;
}
function AddKid({ checked, first, lula }: { checked: boolean; first: boolean; /** What LULA itself has open. */ lula: Open }) {
  const [open, setOpen] = useState(first);
  const [birthDate, setBirthDate] = useState("");
  const [grade, setGrade] = useState<number | "">("");
  const young = grade !== "" && schoolOf(grade) === "elementary";
  const deck = grade !== "" && birthDate !== "" && meetSide(Math.floor(ageFrom(birthDate)), grade) === "deck";
  const [username, setUsername] = useState("");
  const [s, setS] = useState<Switches>(START);
  const { busy, run, note } = useRun();
  if (!open)
    return (
      <div>
        <button type="button" className="lula-btn lula-btn-quiet" onClick={() => setOpen(true)}>
          Add a kid
        </button>
        {note}
      </div>
    );
  return (
    <form method="post"
      className={card}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (await run(() => addKid({ name: f.get("name"), birthDate, grade, username, password: f.get("password"), switches: s, listen: f.get("listen") === "on", agree: f.get("agree") === "on" }), `Done. They can start now. Sign out first, then they sign in as ${username}.`)) {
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
          <span className="mt-1 block text-sm font-normal text-[var(--soft)]">Kindergarten through age 17.</span>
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
        <p className="mt-7 text-lg leading-relaxed text-[var(--soft)]">Elementary kids play in LULA Littles, a side made just for them. No typing, no voice.{deck ? "" : " There's nothing to switch on."}</p>
      ) : null}
      {(!young || deck) && (
        <>
      <h3 className="mt-7 text-xl font-extrabold">What can they do?</h3>
      <SwitchList value={s} onChange={setS} teen={!birthDate || teenish(birthDate)} deck={deck} checked={checked} open={lula} busy={busy} />
        </>
      )}
      {grade !== "" && grade <= 2 && (
        <label className="mt-6 flex items-start gap-3 leading-snug">
          <input name="listen" type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[#FFC93C]" />
          <span>
            <strong>{LISTEN.name} (optional).</strong> {LISTEN.about}
          </span>
        </label>
      )}
      <label className="mt-6 flex items-start gap-3 leading-snug">
        <input name="agree" type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[#FFC93C]" />
        <span>
          I&apos;m their parent or guardian. I give my permission for this account{young && !deck ? "" : ", for what I switched on above"} and for LULA to keep their name, birth date, grade and what they do here. I can change it or delete the account any time.{" "}
          <a href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-4">Privacy<span className="sr-only"> (opens in a new tab)</span></a>
        </span>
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

type Need = { key: string; text: string; button: string; go: () => void };

const TAB_IDS: Tab[] = ["home", "learning", "rewards", "safety", "adults", "settings"];

export function FamilyHome({ family, token, invited, tutoring, rewards, start }: { family: Family; token: string | null; invited: boolean; tutoring: FamilyTutoring | null; rewards: FamilyRewards | null; /** Which kid (1 is the first) and tab the address asks for, so a refresh or a saved link comes back to the same place. */ start?: { kid?: number; tab?: string } }) {
  const { busy, run, note } = useRun();
  const [asked, setAsked] = useState<Record<string, number>>({});
  const [who, setWho] = useState<string | null>(family.kids[(start?.kid ?? 1) - 1]?.id ?? null);
  const [tab, setTab] = useState<Tab>(TAB_IDS.find((t) => t === start?.tab) ?? "home");
  const panel = useRef<HTMLDivElement>(null);
  if (!family.verified) return <Confirm email={family.email} token={token} invited={invited} />;
  const { kids } = family;
  const at = Math.max(0, kids.findIndex((k) => k.id === who));
  const kid = kids[at];
  const own = kids.filter((k) => k.role === "own");
  // The address keeps up, without a page load.
  const show = (id: string, t: Tab) => {
    setWho(id);
    setTab(t);
    const u = new URL(window.location.href);
    u.searchParams.set("kid", String(kids.findIndex((k) => k.id === id) + 1));
    u.searchParams.set("tab", t);
    window.history.replaceState(null, "", u);
  };
  const open = (id: string, t: Tab) => {
    show(id, t);
    panel.current?.scrollIntoView({ block: "start" });
  };
  const mine = kids.filter((k) => k.role !== "see");
  // An educator who wrote to this family by email, and isn't paired with any of their kids yet.
  const offers: Need[] = (tutoring?.choices ?? [])
    .filter((c) => tutoring!.invited.includes(c.id) && !mine.some((k) => tutoring!.kids[k.id]?.tutors.some((t) => t.tutor === c.id)))
    .flatMap((c) => {
      const k = mine.find((x) => c.schools.includes(x.school));
      return k ? [{ key: `offer-${c.id}`, text: `${c.name} offered to tutor ${mine.filter((x) => c.schools.includes(x.school)).length > 1 ? "one of your kids" : k.name}`, button: "Answer", go: () => open(k.id, "learning") }] : [];
    });
  const needs: Need[] = [...offers, ...mine
    .flatMap((k) => [
      ...(family.open.prizes ? rewards?.orders ?? [] : []).filter((o) => o.kid === k.id && o.status === "asked").map((o) => ({ key: o.id, text: `${k.name} asked for a reward: ${o.title}`, button: "Answer", go: () => open(k.id, "rewards") })),
      ...(tutoring?.kids[k.id]?.tutors ?? []).filter((t) => t.status === "invited").map((t) => ({ key: t.id, text: `${t.name} would like to tutor ${k.name}`, button: "Answer", go: () => open(k.id, "learning") })),
    ])];
  return (
    <div className="space-y-6">
      {family.invites.map((v) => (
        <section key={v.id} className={`${card} border-2 border-[var(--gold)]`}>
          <h2 className="text-2xl font-extrabold">
            {v.from} invited you to {v.can === "manage" ? `be a parent or guardian for ${v.kid}` : `follow along with ${v.kid}`}
          </h2>
          <p className="mt-2 max-w-3xl text-lg text-[var(--soft)]">
            You&apos;ll see {v.kid}&apos;s planet, what they&apos;re learning and what they&apos;ve been up to. {v.can === "manage" && "After we talk with you once, you can change things too."}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <button type="button" className="lula-btn" disabled={busy} onClick={() => run(() => answerInvite(v.id, true), "You're in.")}>
              Yes, count me in
            </button>
            <button type="button" className={link} disabled={busy} onClick={() => run(() => answerInvite(v.id, false), "OK. We took the invite away.")}>
              No thanks
            </button>
          </div>
        </section>
      ))}
      {family.asking.map((a) => (
        <section key={a.id} className={`${card} border-2 border-[var(--gold)]`}>
          <h2 className="text-2xl font-extrabold">{a.name} listed you as their parent or guardian</h2>
          <p className="mt-2 text-lg text-[var(--soft)]">Add them and you give your permission for their LULA account. Friends, messages, voice and sending in games start switched off.</p>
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
      {needs.length > 0 && (
        <section className="rounded-2xl border-2 border-[var(--gold)] px-5 py-4 sm:px-8">
          <h2 className="text-xl font-extrabold">Waiting on you</h2>
          <ul className="divide-y divide-[var(--line)]">
            {needs.map((n) => (
              <li key={n.key} className="flex items-center justify-between gap-6 py-1">
                <span className="text-lg leading-snug">{n.text}</span>
                <button type="button" className={link} onClick={n.go}>
                  {n.button}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!family.checked && own.length > 0 && (
        <p className="rounded-2xl bg-[var(--panel)] p-5 text-lg leading-relaxed">
          <strong>Your kids can play and learn now.</strong> Classes with educators, tutoring, prizes and meeting friends open after we&apos;ve talked with you once. We&apos;ll reach out.
        </p>
      )}
      {note}
      {kid && (
        <>
          <FamilySky kids={kids} picked={at} onPick={(i) => show(kids[i].id, tab)} />
          <div ref={panel} className="scroll-mt-20">
            <Kid key={kid.id} k={kid} on={family.open} others={own.filter((k) => k.id !== kid.id)} tab={tab} setTab={(t) => show(kid.id, t)} tutoring={tutoring} rewards={rewards} />
          </div>
        </>
      )}
      {invited && !kids.length && !family.invites.length && (
        <section className={card}>
          <h2 className="text-2xl font-extrabold">Did a parent invite you?</h2>
          <p className="mt-2 max-w-3xl text-lg leading-relaxed text-[var(--soft)]">
            Invites show up here on their own, but only for the email they were sent to. You&apos;re signed in as <strong className="break-words text-white">{family.email}</strong>. If that&apos;s not the one, ask the parent to invite this email.
          </p>
        </section>
      )}
      {own.length < MAX_KIDS && <AddKid lula={family.open} checked={family.checked} first={!invited && !kids.length && !family.asking.length && !family.invites.length} />}
      {!invited && !kids.length && !family.invites.length && (
        <p className="text-[var(--soft)]">
          Here because a parent invited you? Invites only show up for the email they were sent to. You&apos;re signed in as <strong className="break-words text-white">{family.email}</strong>.
        </p>
      )}
      {kids.length > 0 && (
        <section className="grid gap-x-10 gap-y-4 border-t border-[var(--line)] pt-6 sm:grid-cols-2">
          <label className="flex items-start gap-3 text-lg font-semibold leading-snug">
            <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#FFC93C]" checked={family.weekly} disabled={busy} onChange={(e) => run(() => setWeekly(e.target.checked), "Saved.")} />
            <span>
              Email me each Sunday with what they did
              <span className="block text-base font-normal text-[var(--soft)]">It goes to {family.email}.</span>
            </span>
          </label>
          <p className="text-lg leading-snug">
            <strong>Questions, or something&apos;s wrong?</strong>
            <span className="block text-base text-[var(--soft)]">
              Write to{" "}
              <a href="mailto:hello@4everforward.net" className="font-semibold text-white underline underline-offset-4">
                hello@4everforward.net
              </a>
              . A person answers.
            </span>
            <Link href="/lula/family/account" className="mt-2 inline-block text-base font-semibold text-white underline underline-offset-4">
              Your account: name, password, email
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}
