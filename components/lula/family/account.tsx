"use client";

import Link from "next/link";
import { useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { askEmailChange, askToClose, saveDetails } from "@/lib/actions/lula-account";
import { setWeekly } from "@/lib/actions/lula-family";
import { leaveLula } from "@/lib/lula/leave";
import { createClient } from "@/lib/supabase/client";
import { box, link } from "./fields";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-8";
const label = "block font-semibold";
const hint = "mt-1 block text-base font-normal text-[var(--soft)]";
type Done = { success: true } | { success: false; error: string };

function You({ name, phone }: { name: string; phone: string }) {
  const { busy, run, note } = useRun();
  const [v, setV] = useState({ name, phone });
  const same = v.name.trim() === name && v.phone.trim() === phone;
  return (
    <section className={card} aria-labelledby="acct-you">
      <h2 id="acct-you" className="text-2xl font-extrabold">You</h2>
      <form
        className="mt-4 grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => saveDetails(v), "Saved.");
        }}
      >
        <label className={label}>
          Your name
          <input className={box} required minLength={2} maxLength={120} autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </label>
        <label className={label}>
          Your phone
          <input className={box} type="tel" maxLength={40} autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
          <span className={hint}>So we can reach you about your kid. We don&apos;t share it.</span>
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className="lula-btn" disabled={busy || same}>
            Save
          </button>
        </div>
      </form>
      {note}
    </section>
  );
}

function Password({ email }: { email: string }) {
  const { busy, run, note } = useRun();
  const [v, setV] = useState({ now: "", next: "", again: "" });
  // The browser already holds their session, so the change is theirs to make. The old password proves it's them and not somebody at an open laptop.
  const change = async (): Promise<Done> => {
    if (v.next.length < 8) return { success: false, error: "Use at least 8 characters." };
    if (v.next !== v.again) return { success: false, error: "The two new passwords don't match." };
    if (v.next === v.now) return { success: false, error: "Pick a password that's different from the one you have." };
    const supabase = createClient();
    const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: v.now });
    if (wrong) return { success: false, error: "That isn't your password now. Try again, or get a reset link below." };
    const { error } = await supabase.auth.updateUser({ password: v.next });
    if (error) return { success: false, error: "That didn't save. Try a different password." };
    setV({ now: "", next: "", again: "" });
    return { success: true };
  };
  return (
    <form
      className="mt-5 grid gap-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run(change, "Your password is changed.");
      }}
    >
      <label className={label}>
        Password now
        <input className={box} type="password" required autoComplete="current-password" value={v.now} onChange={(e) => setV({ ...v, now: e.target.value })} />
      </label>
      <label className={label}>
        New password
        <input className={box} type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={v.next} onChange={(e) => setV({ ...v, next: e.target.value })} />
      </label>
      <label className={label}>
        New password again
        <input className={box} type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={v.again} onChange={(e) => setV({ ...v, again: e.target.value })} />
      </label>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:col-span-3">
        <button type="submit" className="lula-btn" disabled={busy || !v.now || !v.next || !v.again}>
          Change my password
        </button>
        <Link href="/network/lula/forgot-password" className={link}>
          Forgot it? Get a reset link
        </Link>
      </div>
      <div className="sm:col-span-3">{note}</div>
    </form>
  );
}

function NewEmail({ email }: { email: string }) {
  const { busy, run, note } = useRun();
  const [to, setTo] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <details className="mt-6 border-t border-[var(--line)] pt-4">
      <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold">Use a different email</summary>
      <p className="mt-1 max-w-2xl text-lg leading-relaxed text-[var(--soft)]">Your email is how we know you&apos;re the parent or guardian. So a person checks with you before it changes. Ask here and we&apos;ll write to you at {email}.</p>
      {sent ? (
        <p role="status" className="mt-4 text-lg font-semibold text-[#45F0A0]">
          Got it. Nothing changes until a person has checked with you. Look for our email.
        </p>
      ) : (
        <form
          className="mt-4 flex flex-wrap items-end gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => askEmailChange({ email: to }))) setSent(true);
          }}
        >
          <label className={`${label} min-w-64 flex-1`}>
            The email you want to use
            <input className={box} type="email" required maxLength={200} autoComplete="email" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="submit" className="lula-btn lula-btn-quiet" disabled={busy || !to.trim()}>
            Ask to change it
          </button>
        </form>
      )}
      {note}
    </details>
  );
}

function Close({ made }: { made: string[] }) {
  const { busy, run, note } = useRun();
  const [why, setWhy] = useState("");
  const [sure, setSure] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <section className={card} aria-labelledby="acct-close">
      <h2 id="acct-close" className="text-2xl font-extrabold">Close your account</h2>
      <details className="mt-2">
        <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold">I want to close it</summary>
        <div className="mt-2 max-w-2xl space-y-3 text-lg leading-relaxed text-[var(--soft)]">
          <p>You can ask us to delete your account. A person writes back first to make sure it&apos;s you. Nothing is deleted until then.</p>
          {made.length > 0 ? (
            <p>
              Closing it also deletes the kid accounts you made: <strong className="text-white">{made.join(", ")}</strong>. Their points, planets and games go too, and it can&apos;t be undone.
            </p>
          ) : (
            <p>You haven&apos;t made any kid accounts, so only yours would go.</p>
          )}
          <p>Only want one kid off LULA? Open that kid on your family page, then Settings.</p>
        </div>
        {sent ? (
          <p role="status" className="mt-4 text-lg font-semibold text-[#45F0A0]">
            Got it. Nothing is deleted yet. Look for our email.
          </p>
        ) : (
          <form
            className="mt-4 max-w-2xl space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run(() => askToClose({ why, sure }))) setSent(true);
            }}
          >
            <label className={label}>
              Anything you want us to know
              <textarea className={`${box} min-h-24`} maxLength={1000} value={why} onChange={(e) => setWhy(e.target.value)} />
              <span className={hint}>You don&apos;t have to say why.</span>
            </label>
            <label className="flex items-start gap-3 text-lg font-semibold leading-snug">
              <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#FFC93C]" checked={sure} onChange={(e) => setSure(e.target.checked)} />
              <span>I want my LULA account closed{made.length > 0 ? ", and the kid accounts I made deleted" : ""}.</span>
            </label>
            <button type="submit" className="lula-btn lula-btn-quiet" disabled={busy || !sure}>
              Ask to close my account
            </button>
          </form>
        )}
        {note}
      </details>
    </section>
  );
}

export function AccountPage({ name, email, phone, verified, weekly, kids }: { name: string; email: string; phone: string; verified: boolean; weekly: boolean; kids: { n: number; name: string; /** They can change this kid's settings. */ mine: boolean; /** They made this kid's account. */ made: boolean }[] }) {
  const { busy, run, note } = useRun();
  const [leaving, setLeaving] = useState(false);
  const out = (everywhere: boolean) => () => {
    setLeaving(true);
    void leaveLula("/lula/sign-in", everywhere);
  };
  return (
    <div className="space-y-6">
      {!verified && (
        <p className="rounded-2xl border-2 border-[var(--gold)] p-5 text-lg leading-relaxed">
          <strong>Your email isn&apos;t confirmed yet.</strong> Open the link we sent to {email}.{" "}
          <Link href="/lula/family" className="font-semibold underline underline-offset-4">
            Send it again
          </Link>
          {" "}Wrong address? Ask to change it under Signing in.
        </p>
      )}
      <You name={name} phone={phone} />
      <section className={card} aria-labelledby="acct-in">
        <h2 id="acct-in" className="text-2xl font-extrabold">Signing in</h2>
        <p className="mt-2 text-lg">
          You sign in with <strong className="break-words">{email}</strong>.
        </p>
        <Password email={email} />
        <NewEmail email={email} />
      </section>
      <section className={card} aria-labelledby="acct-kids">
        <h2 id="acct-kids" className="text-2xl font-extrabold">Your kids&apos; accounts</h2>
        {kids.length ? (
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {kids.map((k) => (
              <li key={k.n} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
                <span className="text-xl font-bold">{k.name}</span>
                {k.mine ? (
                  <span className="flex flex-wrap gap-x-6">
                    <Link href={`/lula/family?kid=${k.n}&tab=settings`} className={`${link} inline-flex items-center`}>
                      Sign-in name and password
                    </Link>
                    <Link href={`/lula/family?kid=${k.n}&tab=safety`} className={`${link} inline-flex items-center`}>
                      What&apos;s switched on
                    </Link>
                    <Link href={`/lula/family?kid=${k.n}&tab=adults`} className={`${link} inline-flex items-center`}>
                      Other grown-ups
                    </Link>
                  </span>
                ) : (
                  <span className="text-[var(--soft)]">You follow along. Their parent changes their settings.</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-lg text-[var(--soft)]">No kids yet.</p>
        )}
        <Link href="/lula/family" className={`${link} mt-3 inline-flex items-center`}>
          {kids.length ? "Add another kid on your family page" : "Add your kid on your family page"}
        </Link>
      </section>
      {verified && kids.length > 0 && (
        <section className={card} aria-labelledby="acct-mail">
          <h2 id="acct-mail" className="text-2xl font-extrabold">Emails from us</h2>
          <label className="mt-4 flex items-start gap-3 text-lg font-semibold leading-snug">
            <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#FFC93C]" checked={weekly} disabled={busy} onChange={(e) => run(() => setWeekly(e.target.checked), "Saved.")} />
            <span>
              Email me each Sunday with what they did
              <span className={hint}>It goes to {email}. We always email you when a permission or your account changes.</span>
            </span>
          </label>
          {note}
        </section>
      )}
      <section className={card} aria-labelledby="acct-out">
        <h2 id="acct-out" className="text-2xl font-extrabold">Signing out</h2>
        <p className="mt-2 max-w-2xl text-lg leading-relaxed text-[var(--soft)]">Sign out before your kid signs in on this device. If you left your account open somewhere else, like a library computer, sign out everywhere.</p>
        <div className="mt-5 flex flex-wrap gap-4">
          <button type="button" className="lula-btn" disabled={leaving} onClick={out(false)}>
            Sign out
          </button>
          <button type="button" className="lula-btn lula-btn-quiet" disabled={leaving} onClick={out(true)}>
            Sign out everywhere
          </button>
        </div>
      </section>
      <Close made={kids.filter((k) => k.made).map((k) => k.name)} />
      <p className="text-lg text-[var(--soft)]">
        Something else? Write to{" "}
        <a href="mailto:hello@4everforward.net" className="font-semibold text-white underline underline-offset-4">
          hello@4everforward.net
        </a>
        . A person answers.
      </p>
    </div>
  );
}
