"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, Loader2 } from "lucide-react";
import { MEMBER_PROGRAMS } from "@/lib/lms";
import { requestMembership } from "@/lib/actions/portal";

export function ProgramsList({
  statusByProgram,
}: {
  statusByProgram: Record<string, string>;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const request = async (program: string) => {
    setError(null);
    setBusy(program);
    const res = await requestMembership(program);
    setBusy(null);
    if (!res.success) {
      setError(res.error ?? "Something went wrong");
      return;
    }
    startTransition(() => router.refresh());
  };

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {MEMBER_PROGRAMS.map((p) => {
        const status = statusByProgram[p.slug];
        return (
          <div
            key={p.slug}
            className="rounded-2xl border border-[#CBD2E3] bg-white ff-light p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-accent)]">
                {p.audience}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[#0F1E45]">{p.label}</h3>
              <p className="mt-1 text-sm text-[var(--ff-muted)] max-w-xl">{p.description}</p>
            </div>
            <div className="shrink-0">
              {status === "approved" ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EEFB] ff-light px-4 py-2.5 text-sm font-semibold text-[var(--ff-secondary)] border border-[#5B7FD1]/40">
                  <Check className="h-4 w-4" /> You&rsquo;re in
                </span>
              ) : status === "pending" ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FEF4E2] ff-light px-4 py-2.5 text-sm font-semibold text-[var(--ff-accent)] border border-[#F2A93B]/40">
                  <Clock className="h-4 w-4" /> Requested
                </span>
              ) : status === "waitlisted" ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F0F4F8] px-4 py-2.5 text-sm font-semibold text-[#3B5B78] border border-[#93b0c8]/40">
                  <Clock className="h-4 w-4" /> Waitlisted
                </span>
              ) : (
                <button
                  onClick={() => request(p.slug)}
                  disabled={busy === p.slug}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-4 py-2.5 text-sm font-semibold text-[#0F1E45] disabled:opacity-60"
                >
                  {busy === p.slug ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Requesting…
                    </>
                  ) : status === "denied" ? (
                    "Request again"
                  ) : (
                    "Request to join"
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
