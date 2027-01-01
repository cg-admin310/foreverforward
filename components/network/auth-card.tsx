"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { signOutAndForget } from "@/lib/network/sign-out";
import { joinOrg, registerForOrg } from "@/lib/actions/network/membership";
import { SELF_SIGNUP_OPEN } from "@/lib/signup";
import { orgPath } from "@/lib/network/constants";
import { siteUrl } from "@/lib/site";
import { Button, Field, Notice, inputClass } from "@/components/network/ui";

/** Whole years from a YYYY-MM-DD birth date, or null while it's incomplete. */
function yearsSince(date: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const now = new Date();
  let age = now.getFullYear() - Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) age -= 1;
  return age;
}

/** Date of birth, plus a parent or guardian's contact for anyone under 18. */
function AgeFields({
  birthDate,
  setBirthDate,
  guardianName,
  setGuardianName,
  guardianEmail,
  setGuardianEmail,
}: {
  birthDate: string;
  setBirthDate: (v: string) => void;
  guardianName: string;
  setGuardianName: (v: string) => void;
  guardianEmail: string;
  setGuardianEmail: (v: string) => void;
}) {
  const age = yearsSince(birthDate);
  return (
    <>
      <Field label="Date of birth">
        <input className={inputClass} type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} autoComplete="bday" required />
      </Field>
      {age !== null && age >= 13 && age < 18 && (
        <div className="space-y-4 rounded-xl border border-[#D5DBEA] bg-[#F0F3FA] ff-light p-4">
          <p className="text-sm text-[#26345F]">
            Because you&apos;re under 18, we&apos;ll email a parent or guardian to ask if it&apos;s OK. You can get in as soon as they agree.
          </p>
          <Field label="Parent or guardian's name">
            <input className={inputClass} value={guardianName} onChange={(e) => setGuardianName(e.target.value)} required />
          </Field>
          <Field label="Their email">
            <input className={inputClass} type="email" value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} required />
          </Field>
        </div>
      )}
    </>
  );
}

/** Where someone goes once they've joined (or asked to): home, or the waiting page. */
function landAfterJoin(orgSlug: string, status: string, guardian?: string | null) {
  // "not_emailed": the guardian email didn't go out, so the waiting page says so instead of "we emailed".
  const waiting = guardian === "not_emailed" ? "waiting?guardian=not_emailed" : "waiting";
  window.location.assign(orgPath(orgSlug, status === "active" ? "home" : waiting));
}

/**
 * The last step of joining for someone already signed in (after sign-in, or
 * after setting a password from an invite): their date of birth and, for
 * teens, a parent or guardian to ask.
 */
export function FinishJoining({ orgSlug, orgName, message }: { orgSlug: string; orgName?: string; message: string }) {
  const [asking, setAsking] = useState(message);
  const [birthDate, setBirthDate] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await joinOrg(orgSlug, { birthDate, guardianName, guardianEmail });
    if (!res.success || !res.data) {
      setError(res.error ?? "We couldn't add you. Try again.");
      setBusy(false);
      return;
    }
    if (res.data.status === "needs_details") {
      setAsking(res.data.message ?? "A few details first.");
      setBusy(false);
      return;
    }
    landAfterJoin(orgSlug, res.data.status, res.data.guardian);
  };

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <p className="text-[15px] text-[#26345F]">One more step to get in{orgName ? ` to ${orgName}` : ""}.</p>
      <Notice tone={error ? "bad" : "warn"}>{error ?? asking}</Notice>
      <AgeFields
        birthDate={birthDate}
        setBirthDate={setBirthDate}
        guardianName={guardianName}
        setGuardianName={setGuardianName}
        guardianEmail={guardianEmail}
        setGuardianEmail={setGuardianEmail}
      />
      <Button type="submit" size="lg" busy={busy} className="w-full">
        Continue
      </Button>
    </form>
  );
}

/** Branded registration or sign-in for one org. */
export function AuthCard({
  mode,
  org,
}: {
  mode: "join" | "sign-in";
  org: { slug: string; name: string; join_mode: "open" | "approval" };
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Signed in, but joining needs a birth date or a guardian first.
  const [details, setDetails] = useState<string | null>(null);

  // The session just changed, so load the next page fresh instead of
  // reusing anything the router cached while signed out.
  const land = (status: string, guardian?: string | null) => landAfterJoin(org.slug, status, guardian);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const supabase = createClient();

    if (mode === "join") {
      const res = await registerForOrg({ orgSlug: org.slug, fullName, email, password, birthDate, guardianName, guardianEmail });
      if (!res.success || !res.data) {
        setError(res.error ?? "We couldn't create your account. Try again.");
        setBusy(false);
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        window.location.assign(orgPath(org.slug, "sign-in"));
        return;
      }
      land(res.data.status, res.data.guardian);
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError("That email and password don't match. Check them and try again.");
      setBusy(false);
      return;
    }
    const res = await joinOrg(org.slug);
    if (!res.success || !res.data) {
      setError(res.error ?? "You're signed in, but we couldn't open this organization.");
      setBusy(false);
      return;
    }
    // A few details are still needed to join this org: ask for them right here.
    if (res.data.status === "needs_details") {
      setDetails(res.data.message ?? "A few details first.");
      setBusy(false);
      return;
    }
    land(res.data.status, res.data.guardian);
  };

  if (details) return <FinishJoining orgSlug={org.slug} orgName={org.name} message={details} />;

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      {error && <Notice>{error}</Notice>}
      {mode === "join" && (
        <Field label="Your name">
          <input
            className={inputClass}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
          />
        </Field>
      )}
      {mode === "join" && (
        <AgeFields
          birthDate={birthDate}
          setBirthDate={setBirthDate}
          guardianName={guardianName}
          setGuardianName={setGuardianName}
          guardianEmail={guardianEmail}
          setGuardianEmail={setGuardianEmail}
        />
      )}
      <Field label="Email">
        <input
          className={inputClass}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password" hint={mode === "join" ? "At least 8 characters." : undefined}>
        <input
          className={inputClass}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "join" ? "new-password" : "current-password"}
          minLength={mode === "join" ? 8 : undefined}
          required
        />
      </Field>
      <Button type="submit" size="lg" busy={busy} className="w-full">
        {mode === "join" ? "Create my account" : "Sign in"}
      </Button>
      {mode === "sign-in" && (
        <p className="text-center text-sm">
          <Link href={orgPath(org.slug, "forgot-password")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
            Forgot your password?
          </Link>
        </p>
      )}
      {mode === "join" && (
        <p className="text-sm leading-relaxed text-[var(--ff-muted)]">
          By creating an account, you agree to our{" "}
          <a href={siteUrl("/terms")} className="font-semibold text-[#0F1E45] underline underline-offset-2">
            Terms of Use
          </a>{" "}
          and{" "}
          <a href={siteUrl("/privacy")} className="font-semibold text-[#0F1E45] underline underline-offset-2">
            Privacy Policy
          </a>
          . If you&apos;re under 18, your parent or guardian agrees for you.
        </p>
      )}
      {mode === "join" && org.join_mode === "approval" && (
        <p className="text-sm text-[var(--ff-muted)]">
          {org.name} approves each new member, so there may be a short wait before you get in.
        </p>
      )}
      <p className="pt-1 text-center text-sm text-[var(--ff-muted)]">
        {mode === "join" ? (
          <>
            Already have an account?{" "}
            <Link href={orgPath(org.slug, "sign-in")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
              Sign in
            </Link>
          </>
        ) : SELF_SIGNUP_OPEN ? (
          <>
            New here?{" "}
            <Link href={orgPath(org.slug, "join")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>New here? Ask your instructor or Forever Forward staff to add you.</>
        )}
      </p>
    </form>
  );
}

/** For someone already signed in to the network who isn't in this org yet. */
export function JoinAsExisting({ org, name }: { org: { slug: string; name: string }; name: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [birthDate, setBirthDate] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");

  const join = async () => {
    setBusy(true);
    setError(null);
    const res = await joinOrg(org.slug, asking ? { birthDate, guardianName, guardianEmail } : {});
    if (!res.success || !res.data) {
      setError(res.error ?? "We couldn't add you. Try again.");
      setBusy(false);
      return;
    }
    if (res.data.status === "needs_details") {
      setAsking(res.data.message ?? "A few details first.");
      setBusy(false);
      return;
    }
    landAfterJoin(org.slug, res.data.status, res.data.guardian);
  };

  const switchAccount = async () => {
    await signOutAndForget();
    window.location.reload();
  };

  return (
    <div className="space-y-4">
      {error && !asking && <Notice>{error}</Notice>}
      <p className="text-[15px] text-[#26345F]">
        You&apos;re signed in as <span className="font-semibold text-[#0F1E45]">{name}</span>. Your account works
        across the network, so there&apos;s nothing new to set up.
      </p>
      {asking && (
        <div className="space-y-4">
          <Notice tone={error ? "bad" : "warn"}>{error ?? asking}</Notice>
          <AgeFields
            birthDate={birthDate}
            setBirthDate={setBirthDate}
            guardianName={guardianName}
            setGuardianName={setGuardianName}
            guardianEmail={guardianEmail}
            setGuardianEmail={setGuardianEmail}
          />
        </div>
      )}
      <Button size="lg" busy={busy} onClick={join} className="w-full">
        Join {org.name}
      </Button>
      <button
        type="button"
        onClick={switchAccount}
        className="mx-auto block text-sm text-[var(--ff-muted)] underline-offset-2 hover:underline"
      >
        Use a different account
      </button>
    </div>
  );
}
