"use client";

// Member portal sign-up. Portal accounts are for adults: anyone under 18 is sent
// to the Learning Network's join page, where the age check (13+) and the
// parent-or-guardian email consent live, instead of getting a portal account.

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowRight, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signUpMember } from "@/lib/actions/member-auth";
import type { MemberKind } from "@/types/database";

const TEEN_JOIN_HREF = "/network/forever-forward/join";

type AgeGroup = "" | "adult" | "minor";

export function SignupForm() {
  const router = useRouter();
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("");
  const [kind, setKind] = useState<MemberKind>("father");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Either way of saying "under 18" sends them to the Learning Network.
  const isMinor = ageGroup === "minor" || kind === "youth";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMinor || ageGroup !== "adult") return;
    setError(null);
    setLoading(true);

    const res = await signUpMember({
      email,
      password,
      fullName,
      kind,
      confirmedAdult: ageGroup === "adult",
    });
    if (!res.success) {
      setError(res.error ?? "Could not create account");
      setLoading(false);
      return;
    }
    // Sign in with the same credentials.
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      router.push("/portal/login");
      return;
    }
    router.push("/portal");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#0A1533] ff-dark flex items-center justify-center p-4 py-12">
      <div className="absolute inset-0 bg-starfield bg-starfield-twinkle opacity-60" aria-hidden />
      <main className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <Link href="/" className="inline-block text-3xl font-bold" aria-label="Forever Forward home">
            <span className="text-[var(--ff-accent)]">Forever</span>
            <span className="text-white">Forward</span>
          </Link>
          <h1 className="mt-3 text-xl font-semibold text-white">Create your member account</h1>
          <p className="mt-1 text-sm text-white/70">Free self-paced courses. Accounts are for adults 18 and up.</p>
        </div>

        <div className="bg-[#1B2D5C] ff-dark rounded-2xl p-8 border border-[#33447A] shadow-2xl">
          {error && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-lg bg-[#0F1E45] ff-dark border border-[#FFC85C] flex items-start gap-3"
            >
              <AlertCircle className="h-5 w-5 text-[#FFC85C] shrink-0 mt-0.5" aria-hidden />
              <p className="text-white text-sm">{error}</p>
            </div>
          )}
          <form method="post" onSubmit={submit} className="space-y-5">
            <fieldset>
              <legend className="block text-sm font-medium text-white mb-2">
                Are you 18 or older? <span className="text-xs font-normal text-white/70">(required)</span>
              </legend>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
                <label htmlFor="signup-age-adult" className="inline-flex items-center gap-2 text-white">
                  <input
                    id="signup-age-adult"
                    type="radio"
                    name="ageGroup"
                    value="adult"
                    checked={ageGroup === "adult"}
                    onChange={() => setAgeGroup("adult")}
                    required
                    className="h-5 w-5 accent-[#F2A93B]"
                  />
                  Yes, I&apos;m 18 or older
                </label>
                <label htmlFor="signup-age-minor" className="inline-flex items-center gap-2 text-white">
                  <input
                    id="signup-age-minor"
                    type="radio"
                    name="ageGroup"
                    value="minor"
                    checked={ageGroup === "minor"}
                    onChange={() => setAgeGroup("minor")}
                    className="h-5 w-5 accent-[#F2A93B]"
                  />
                  No, I&apos;m under 18
                </label>
              </div>
            </fieldset>

            <Field id="signup-kind" label="I am a…">
              <select
                id="signup-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as MemberKind)}
                className="input-dark"
              >
                <option value="father">Father</option>
                <option value="guardian">Parent or guardian</option>
                <option value="other">Other adult</option>
                <option value="youth">Teen or student under 18</option>
              </select>
            </Field>

            <div aria-live="polite">
              {isMinor && (
                <div className="rounded-xl border border-[#FFC85C] bg-[#0F1E45] ff-dark p-5 text-sm text-white/80 space-y-3">
                  <h2 className="text-base font-semibold text-white">
                    Under 18? Join through the Learning Network.
                  </h2>
                  <p>
                    Member portal accounts are for adults. Teens 13 to 17 can take the same free
                    courses on the Forever Forward Learning Network. A parent or guardian says OK
                    by email before you get in.
                  </p>
                  <Link
                    href={TEEN_JOIN_HREF}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F2A93B] px-4 py-2.5 font-semibold text-[#0F1E45]"
                  >
                    Join the Learning Network
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <p className="text-white/70">
                    Under 13? Our online courses are for ages 13 and up. A parent can look at{" "}
                    <Link
                      href="/programs/stories-from-my-future"
                      className="text-[var(--ff-accent)] underline underline-offset-2"
                    >
                      Stories from My Future
                    </Link>{" "}
                    (ages 6 to 12) instead.
                  </p>
                </div>
              )}
            </div>

            {!isMinor && (
              <>
                <Field id="signup-name" label="Your name">
                  <input
                    id="signup-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    autoComplete="name"
                    className="input-dark"
                  />
                </Field>
                <Field id="signup-email" label="Email">
                  <input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="input-dark"
                  />
                </Field>
                <Field id="signup-password" label="Password" hint="At least 8 characters.">
                  <input
                    id="signup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    aria-describedby="signup-password-hint"
                    className="input-dark"
                  />
                </Field>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] py-3 font-semibold text-[#0F1E45] disabled:opacity-60"
                >
                  <UserPlus className="h-5 w-5" aria-hidden />
                  {loading ? "Creating…" : "Create account"}
                </button>
              </>
            )}
          </form>
          <p className="mt-6 text-center text-white/70 text-sm">
            Already have an account?{" "}
            <Link href="/portal/login" className="text-[var(--ff-accent)] underline-offset-2 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      {/* No outline reset here: keyboard focus uses the site-wide :focus-visible ring. */}
      <style>{`
        .input-dark {
          width: 100%;
          min-height: 2.75rem;
          padding: 0.6rem 0.75rem;
          border-radius: 0.5rem;
          background: #0A1533;
          border: 1px solid #9AA6C4;
          color: white;
        }
        .input-dark:focus { border-color: #F2A93B; }
      `}</style>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-white mb-1.5">
        {label} <span className="text-xs font-normal text-white/70">(required)</span>
      </label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-0.5 mb-1.5 text-xs text-white/70">
          {hint}
        </p>
      )}
      {children}
    </div>
  );
}
