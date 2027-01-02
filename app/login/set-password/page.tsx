"use client";

// Where a staff member lands from the one-time link in their email: a new
// person setting a first password, or anyone an admin sent a new link to.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { staffLanding } from "@/lib/actions/staff-home";
import { createClient } from "@/lib/supabase/client";

type State = "checking" | "ready" | "invalid" | "saved";

export default function SetStaffPasswordPage() {
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // The link works once, so it must only be used once, even if this runs twice.
    if (started.current) return;
    started.current = true;
    (async () => {
      const url = new URL(window.location.href);
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");
      // Take the one-time code out of the address bar.
      window.history.replaceState(window.history.state, "", window.location.pathname);
      if (!tokenHash || (type !== "invite" && type !== "recovery")) return setState("invalid");
      try {
        const { error: bad } = await createClient().auth.verifyOtp({ token_hash: tokenHash, type });
        setState(bad ? "invalid" : "ready");
      } catch {
        setState("invalid");
      }
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 10) return setError("Use at least 10 characters.");
    if (password !== again) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      const { error: bad } = await createClient().auth.updateUser({ password });
      if (bad) {
        setBusy(false);
        return setError(bad.message);
      }
      const to = await staffLanding(null);
      if (to) return window.location.assign(to);
      // The password is saved, but this account isn't on the staff list (or was turned off).
      setState("saved");
    } catch {
      setError("That didn't go through. Check your connection and try again.");
    }
    setBusy(false);
  };

  const field = "bg-[#0F1E45] ff-dark border-[#33447A] text-white placeholder:text-white/70 focus:border-[var(--ff-ring)]";

  return (
    <div className="min-h-screen bg-[#0F1E45] ff-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <p className="text-3xl font-bold">
              <span className="text-[var(--ff-accent)]">Forever</span>
              <span className="text-white">Forward</span>
            </p>
          </Link>
          <p className="text-white/60 mt-2">Staff sign-in</p>
        </div>

        <div className="bg-[#1B2D5C] ff-dark rounded-2xl p-8 border border-[#33447A] shadow-2xl">
          <h1 className="text-xl font-semibold text-white mb-6 text-center">Set your password</h1>

          {state === "checking" && <p className="text-center text-sm text-white/80">Checking your link…</p>}

          {state === "invalid" && (
            <div className="space-y-4 text-sm text-white">
              <p role="alert" className="rounded-lg border border-[#F2A93B]/40 bg-[#F2A93B]/10 p-4">
                This link has run out or was already used. Links work once, and only for about a day.
              </p>
              <p className="text-white/80">
                Get a new one from{" "}
                <Link href="/login?forgot=1" className="font-semibold text-[var(--ff-accent)] underline underline-offset-4">
                  Forgot your password?
                </Link>{" "}
                on the staff sign-in page, or ask an admin to send one from Settings.
              </p>
              <Link href="/login" className="block text-center font-semibold text-[var(--ff-accent)] underline underline-offset-4">
                Back to sign in
              </Link>
            </div>
          )}

          {state === "saved" && (
            <div className="space-y-4 text-sm text-white">
              <p className="rounded-lg border border-white/20 bg-white/5 p-4">Your password is saved.</p>
              <p role="alert" className="rounded-lg border border-[#F2A93B]/40 bg-[#F2A93B]/10 p-4">
                This account isn&apos;t on the staff list right now, so the staff area won&apos;t open. Ask an admin.
              </p>
            </div>
          )}

          {state === "ready" && (
            <form method="post" onSubmit={save} className="space-y-5">
              {error && (
                <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </p>
              )}
              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-white/80 mb-2">
                  New password
                </label>
                <Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={10} required className={field} />
                <p className="mt-1 text-xs text-white/70">At least 10 characters.</p>
              </div>
              <div>
                <label htmlFor="new-password-again" className="block text-sm font-medium text-white/80 mb-2">
                  Type it again
                </label>
                <Input id="new-password-again" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required className={field} />
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Saving…" : "Save my password"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
