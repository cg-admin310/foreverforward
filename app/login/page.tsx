"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mail, Lock, LogIn, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { staffLanding } from "@/lib/actions/staff-home";
import { askForStaffLink } from "@/lib/actions/staff-forgot";

const NOT_STAFF = "This sign-in is for Forever Forward staff, and that account isn't on the staff list.";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Someone signed in elsewhere on the site who opened a staff page.
  const [notStaff, setNotStaff] = useState(false);
  // "Forgot your password?": the same card, with one box and one button.
  const [forgot, setForgot] = useState(false);
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (asked.get("not") === "staff") setNotStaff(true);
    if (asked.get("forgot") === "1") setForgot(true);
  }, []);
  const [forgotNote, setForgotNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotNote(null);
    setSending(true);
    try {
      const result = await askForStaffLink(email);
      setForgotNote({ ok: result.ok, text: result.message });
    } catch {
      setForgotNote({ ok: false, text: "That didn't go through. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
        setIsLoading(false);
        return;
      }

      // Back to the page they were headed to, or the start page for their role.
      const to = await staffLanding(new URLSearchParams(window.location.search).get("next"));
      if (!to) {
        setNotStaff(true);
        setIsLoading(false);
        return;
      }
      router.push(to);
      router.refresh();
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1E45] ff-dark flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23C9A84C' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <h1 className="text-3xl font-bold">
              <span className="text-[var(--ff-accent)]">Forever</span>
              <span className="text-white">Forward</span>
            </h1>
          </Link>
          <p className="text-white/60 mt-2">Staff sign-in</p>
        </div>

        {/* Login Card */}
        <div className="bg-[#1B2D5C] ff-dark rounded-2xl p-8 border border-[#33447A] shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-6 text-center">
            {forgot ? "Set a new password" : "Sign in to your account"}
          </h2>

          {forgot && (
            <form method="post" onSubmit={handleForgot} className="space-y-5">
              <p className="text-sm text-white/80">Type the email you sign in with. We&apos;ll email you a link to set a new password. It works once, for about a day.</p>
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-white/80 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
                  <Input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="pl-10 bg-[#0F1E45] ff-dark border-[#33447A] text-white placeholder:text-white/70 focus:border-[var(--ff-ring)]"
                  />
                </div>
              </div>
              {forgotNote && (
                <p role={forgotNote.ok ? "status" : "alert"} className={`rounded-lg border p-4 text-sm ${forgotNote.ok ? "border-[#33447A] bg-[#0F1E45] text-white" : "border-red-500/20 bg-red-500/10 text-red-400"}`}>
                  {forgotNote.text}
                </p>
              )}
              <Button type="submit" disabled={sending} className="w-full h-12 text-base">
                {sending ? "Sending..." : "Email me a link"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setForgot(false);
                  setForgotNote(null);
                }}
                className="block w-full text-center text-sm text-[var(--ff-accent)] hover:underline"
              >
                Back to sign in
              </button>
            </form>
          )}

          {!forgot && error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3"
            >
              <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </motion.div>
          )}

          {!forgot && notStaff && (
            <div role="alert" className="mb-6 rounded-lg border border-[#F2A93B]/40 bg-[#F2A93B]/10 p-4 text-sm text-white">
              <p>{NOT_STAFF}</p>
              <p className="mt-2">
                Parents, kids, educators and learners:{" "}
                <Link href="/sign-in" className="font-semibold text-[var(--ff-accent)] underline underline-offset-4">
                  sign in here
                </Link>
                .
              </p>
            </div>
          )}

          <form method="post" onSubmit={handleSubmit} className={forgot ? "hidden" : "space-y-5"}>
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="pl-10 bg-[#0F1E45] ff-dark border-[#33447A] text-white placeholder:text-white/70 focus:border-[var(--ff-ring)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="pl-10 bg-[#0F1E45] ff-dark border-[#33447A] text-white placeholder:text-white/70 focus:border-[var(--ff-ring)]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setForgot(true);
                }}
                className="mt-2 text-sm text-[var(--ff-accent)] hover:underline"
              >
                Forgot your password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin h-5 w-5"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Signing in...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <LogIn className="h-5 w-5" />
                  Sign In
                </span>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#33447A]">
            <p className="text-center text-white/70 text-sm">
              Not staff?{" "}
              <Link href="/sign-in" className="text-[var(--ff-accent)] hover:underline">
                Use the main sign-in
              </Link>
            </p>
          </div>
        </div>

        {/* Back to site */}
        <p className="text-center mt-6">
          <Link
            href="/"
            className="text-white/70 hover:text-white text-sm transition-colors"
          >
            ← Back to website
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
