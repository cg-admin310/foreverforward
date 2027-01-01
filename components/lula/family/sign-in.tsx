"use client";

// One sign-in for kids (a sign-in name) and grown-ups (an email).

import Link from "next/link";
import { useState } from "react";
import { afterSignIn } from "@/lib/actions/lula-family";
import { loginEmail } from "@/lib/lula/family";
import { signOutAndForget } from "@/lib/network/sign-out";
import { createClient } from "@/lib/supabase/client";
import { box } from "./fields";

export function LulaSignIn({ next }: { next: string | null }) {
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
        const to = next ?? (await afterSignIn().catch(() => "/lula"));
        if (to === "wait") {
          await signOutAndForget();
          setBusy(false);
          return setError("Your account is almost ready. Forever Forward talks with your grown-up first. You can still play everything that's open.");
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
