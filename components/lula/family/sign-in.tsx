"use client";

// One sign-in for kids (a sign-in name) and grown-ups (an email).

import Link from "next/link";
import { useState } from "react";
import { afterSignIn } from "@/lib/actions/lula-family";
import { loginEmail } from "@/lib/lula/family";
import { signOutAndForget } from "@/lib/network/sign-out";
import { createClient } from "@/lib/supabase/client";
import { box } from "./fields";

export function LulaSignIn({ next, back = null }: { next: string | null; /** Where they were on their way to: a kid's page, or a grown-up's. Only used if it is theirs to open. */ back?: string | null }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form method="post"
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError(null);
        const { error: bad } = await createClient().auth.signInWithPassword({ email: loginEmail(String(f.get("who"))), password: String(f.get("password")) });
        if (bad) {
          setBusy(false);
          return setError("Those don't match. Check both and try again.");
        }
        // A fresh page load, so nothing from before signing in sticks around.
        const home = next ?? (await afterSignIn().catch(() => "/lula"));
        // Back to the page they came from, only when it is theirs: a grown-up's own pages, or the side a kid plays on.
        const desk = !!back && /^\/lula\/(studio|family)(\/|$)/.test(back);
        const theirs = desk ? home === "/lula/studio" || (home === "/lula/family" && back!.startsWith("/lula/family")) : home === (back?.startsWith("/lula/little") ? "/lula/little/planet" : "/lula/base");
        const to = !next && back && theirs ? back : home;
        if (to === "wait") {
          await signOutAndForget();
          setBusy(false);
          return setError("Your account isn't open right now. Ask your grown-up to check their family page, or write to hello@4everforward.net.");
        }
        window.location.assign(to);
      }}
    >
      <label className="block font-semibold">
        Sign-in name or email
        <input name="who" required maxLength={200} autoComplete="username" autoCapitalize="none" spellCheck={false} className={box} />
      </label>
      <label className="block font-semibold">
        Password
        <input name="password" type="password" required maxLength={200} autoComplete="current-password" className={box} />
      </label>
      {error && (
        <p role="alert" className="font-semibold text-[#FFB3A1]">
          {error}
        </p>
      )}
      <button type="submit" className="lula-btn w-full" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <div className="space-y-2 pt-2 text-[var(--soft)]">
        <p>Kids: forgot your password? Your parent or guardian can give you a new one from their page.</p>
        <p>
          Grown-ups:{" "}
          <Link href="/network/lula/forgot-password" className="font-semibold text-white underline underline-offset-4">
            reset yours
          </Link>
          , or{" "}
          <Link href="/lula/family" className="font-semibold text-white underline underline-offset-4">
            set up an account
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
