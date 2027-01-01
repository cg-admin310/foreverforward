"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { joinOrg } from "@/lib/actions/network/membership";
import { isLulaParent } from "@/lib/actions/lula-family";
import { isLulaOrg } from "@/lib/lula/school";
import { orgPath } from "@/lib/network/constants";
import { FinishJoining } from "@/components/network/auth-card";
import { Button, Field, Notice, inputClass } from "@/components/network/ui";

/** Ask for a reset link. Always says the same thing, so it never reveals whether an email has an account. */
export function ForgotPasswordForm({ orgSlug }: { orgSlug: string }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: sendError } = await createClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}${orgPath(orgSlug, "reset-password")}`,
    });
    setBusy(false);
    // Rate limits are worth saying; anything else stays generic.
    if (sendError && /rate|too many/i.test(sendError.message)) {
      setError("Too many requests just now. Wait a minute and try again.");
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="space-y-4">
        <Notice tone="good">
          If there&apos;s an account for {email}, we&apos;ve sent a link to set a new password. It can take a minute. Check
          your spam folder too.
        </Notice>
        <Link href={orgPath(orgSlug, "sign-in")} className="block text-center text-sm font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <Field label="Email">
        <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </Field>
      <Button type="submit" size="lg" busy={busy} className="w-full">
        Send me a link
      </Button>
      <Link href={orgPath(orgSlug, "sign-in")} className="block text-center text-sm text-[var(--ff-muted)] underline-offset-2 hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}

type LinkState = "checking" | "ready" | "invalid";

/**
 * Where reset links and invite links land. Picks up the session from the
 * link (either form Supabase sends), then lets the member choose a password.
 */
export function ResetPasswordForm({ orgSlug }: { orgSlug: string }) {
  const [state, setState] = useState<LinkState>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // After the password is saved: what joining the org still needs, or why it couldn't.
  const [details, setDetails] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      setState(ok ? "ready" : "invalid");
      // Take the one-time code out of the address bar.
      window.history.replaceState(window.history.state, "", window.location.pathname);
    };
    (async () => {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.slice(1));
      try {
        if (hash.get("access_token") && hash.get("refresh_token")) {
          const { error: e } = await supabase.auth.setSession({
            access_token: hash.get("access_token")!,
            refresh_token: hash.get("refresh_token")!,
          });
          return finish(!e);
        }
        const tokenHash = url.searchParams.get("token_hash");
        const type = url.searchParams.get("type");
        if (tokenHash && (type === "recovery" || type === "invite")) {
          const { error: e } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          return finish(!e);
        }
        const code = url.searchParams.get("code");
        if (code) {
          const { error: e } = await supabase.auth.exchangeCodeForSession(code);
          if (!e) return finish(true);
        }
      } catch {
        // Fall through to checking for a session the client already picked up.
      }
      const { data } = await supabase.auth.getSession();
      finish(!!data.session);
    })();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      setBusy(false);
      setError(updateError.message);
      return;
    }
    // A LULA parent isn't a member of the class site, so there's nothing to join.
    if (isLulaOrg(orgSlug) && (await isLulaParent().catch(() => false))) return window.location.assign("/lula/family");
    const res = await joinOrg(orgSlug);
    if (!res.success || !res.data) {
      // The password is saved either way; say why they can't get in here yet.
      setBusy(false);
      setJoinError(res.error ?? "Your password is saved, but we couldn't add you here. Try signing in again.");
      return;
    }
    if (res.data.status === "needs_details") {
      setBusy(false);
      setDetails(res.data.message ?? "A few details first.");
      return;
    }
    const waiting = res.data.guardian === "not_emailed" ? "waiting?guardian=not_emailed" : "waiting";
    window.location.assign(orgPath(orgSlug, res.data.status === "active" ? "home" : waiting));
  };

  if (details) return <FinishJoining orgSlug={orgSlug} message={details} />;
  if (joinError) {
    return (
      <div className="space-y-4">
        <Notice tone="good">Your password is saved.</Notice>
        <Notice tone="warn">{joinError}</Notice>
        <Link href={orgPath(orgSlug, "sign-in")} className="block text-center text-sm font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  if (state === "checking") return <p className="text-[15px] text-[var(--ff-muted)]">Checking your link…</p>;
  if (state === "invalid") {
    return (
      <div className="space-y-4">
        <Notice tone="warn">This link has expired or was already used. Links work once and only for a short time.</Notice>
        <Link href={orgPath(orgSlug, "forgot-password")} className="block text-center text-sm font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
          Send me a new link
        </Link>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <Field label="New password" hint="At least 8 characters.">
        <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
      </Field>
      <Field label="Type it again">
        <input className={inputClass} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
      </Field>
      <Button type="submit" size="lg" busy={busy} className="w-full">
        Save my password
      </Button>
    </form>
  );
}
