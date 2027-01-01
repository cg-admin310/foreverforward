"use client";

// A parent or guardian makes their account here.

import Link from "next/link";
import { useState } from "react";
import { setUpParent } from "@/lib/actions/lula-family";
import { createClient } from "@/lib/supabase/client";
import { box } from "./fields";

export function ParentSetup({ signedInAs, invited = false }: { /** They came from a parent's invite. */ invited?: boolean; signedInAs: { name: string; email: string } | null }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form method="post"
      className="grid gap-5 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "");
        setBusy(true);
        setError(null);
        const r = await setUpParent({ name: get("name"), email: get("email"), password: get("password"), phone: get("phone"), birthDate: get("birthDate"), agree: f.get("agree") === "on", invited, website: get("website") }).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
        if (!r.success) {
          setBusy(false);
          return setError(r.error);
        }
        if (r.data.signIn) {
          const { error: bad } = await createClient().auth.signInWithPassword({ email: get("email").trim().toLowerCase(), password: get("password") });
          if (bad) return window.location.assign("/lula/sign-in");
        }
        window.location.assign(invited ? "/lula/family?invited=1" : "/lula/family");
      }}
    >
      {signedInAs && <p className="text-lg text-[var(--soft)] sm:col-span-2">You&apos;re signed in as {signedInAs.email}. We&apos;ll add this to that account.</p>}
      <label className="font-semibold">
        Your name
        <input name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={signedInAs?.name} className={box} />
      </label>
      <label className="font-semibold">
        Your date of birth
        <input name="birthDate" type="date" required autoComplete="bday" className={box} />
        <span className="mt-1 block text-sm font-normal text-[var(--soft)]">We check it and don&apos;t keep it.</span>
      </label>
      {!signedInAs && (
        <>
          <label className="font-semibold">
            Your email
            <input name="email" type="email" required maxLength={200} autoComplete="email" className={box} />
          </label>
          <label className="font-semibold">
            Password
            <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={box} />
            <span className="mt-1 block text-sm font-normal text-[var(--soft)]">At least 8 characters.</span>
          </label>
        </>
      )}
      <label className="font-semibold sm:col-span-2">
        Phone (optional)
        <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={box} />
        <span className="mt-1 block text-sm font-normal text-[var(--soft)]">{invited ? "Leave it out if you're just following along." : "So we can call to talk about classes, friends and voice. We'll email if you leave it out."}</span>
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" defaultValue="" />
      <label className="flex items-start gap-3 leading-snug sm:col-span-2">
        <input name="agree" type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[#FFC93C]" />
        <span>
          {invited ? "I'm 18 or older. If I add kids of my own, I'm their parent or legal guardian." : "I'm the parent or legal guardian of the kids I add."} I agree to the{" "}
          <Link href="/terms" className="font-semibold underline underline-offset-4">Terms of Use</Link> and{" "}
          <Link href="/privacy" className="font-semibold underline underline-offset-4">Privacy Policy</Link> for me and for any kids I add.
        </span>
      </label>
      {error && (
        <p role="alert" className="font-semibold text-[#FFB3A1] sm:col-span-2">
          {error}
        </p>
      )}
      <button type="submit" className="lula-btn justify-self-start" disabled={busy}>
        {busy ? "Setting up…" : "Set up my account"}
      </button>
    </form>
  );
}
