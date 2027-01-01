"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, LogIn, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SELF_SIGNUP_OPEN } from "@/lib/signup";

function LoginInner() {
  const router = useRouter();
  const search = useSearchParams();
  const asked = search.get("next") ?? "";
  // Only a page on this site, so a made-up link can't send someone away after they sign in.
  const next = /^\/portal(\/[\w/-]*)?$/.test(asked) ? asked : "/portal";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // Keep the raw auth message out of sight; say what it means in plain words.
      const msg = error.message.toLowerCase();
      setError(
        msg.includes("invalid") || msg.includes("credentials")
          ? "That email or password didn't match. Try again."
          : msg.includes("confirm")
            ? "Check your email for the link to confirm your account, then sign in."
            : msg.includes("rate") || msg.includes("too many")
              ? "Too many tries. Wait a minute, then try again."
              : "We couldn't sign you in just now. Try again in a moment.",
      );
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#0A1533] ff-dark flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-starfield bg-starfield-twinkle opacity-60" aria-hidden />
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <h1 className="text-3xl font-bold">
              <span className="text-[var(--ff-accent)]">Forever</span>
              <span className="text-white">Forward</span>
            </h1>
          </Link>
          <p className="text-white/60 mt-2">Learning Network sign in</p>
        </div>

        <div className="bg-[#1f1f1e] rounded-2xl p-8 border border-[#333] shadow-2xl">
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}
          <form method="post" onSubmit={submit} className="space-y-5">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full pl-10 pr-3 py-3 rounded-lg bg-[#0A1533] ff-dark border border-[#333] text-white placeholder:text-white/70 focus:border-[var(--ff-ring)] focus:outline-none"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-3 py-3 rounded-lg bg-[#0A1533] ff-dark border border-[#333] text-white placeholder:text-white/70 focus:border-[var(--ff-ring)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] py-3 font-semibold text-[#0F1E45] disabled:opacity-60"
            >
              <LogIn className="h-5 w-5" />
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p className="mt-6 text-center text-white/70 text-sm">
            {SELF_SIGNUP_OPEN ? (
              <>
                New here?{" "}
                <Link href="/portal/signup" className="text-[var(--ff-accent)] hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                New here?{" "}
                <Link href="/network" className="text-[var(--ff-accent)] hover:underline">
                  See the free courses
                </Link>{" "}
                and get on the list for the next class.
              </>
            )}
          </p>
        </div>
        <p className="text-center mt-6">
          <Link href="/" className="text-white/70 hover:text-white text-sm">
            ← Back to website
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function MemberLoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
