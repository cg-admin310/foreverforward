"use client";

// The learner's Data center practice page: the headset agreement (signed by
// typing their name), the headset they've been given, and their confirmed
// results from the simulator.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Headset } from "lucide-react";
import { signXrAgreement } from "@/lib/actions/network/xr";
import { attempt } from "@/lib/network/report-error";
import { XR_AGREEMENT_POINTS, scenarioLabel } from "@/lib/network/xr";
import type { XrPractice } from "@/lib/network/xr-server";
import { Button, Field, Notice, Panel, Pill, formatDay, inputClass } from "@/components/network/ui";
import { ResultSummary } from "@/components/network/cohorts/headsets-tab";

export function PracticeView({ orgId, practice: p, memberName }: { orgId: string; practice: XrPractice; memberName: string }) {
  const router = useRouter();
  const [ticked, setTicked] = useState<boolean[]>(() => XR_AGREEMENT_POINTS.map(() => false));
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allTicked = ticked.every(Boolean);

  const sign = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await attempt(() => signXrAgreement(orgId, p.enrollmentId, name));
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "That didn't save. Check your connection and try again.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#D5DBEA] pb-6">
        <p className="text-sm text-[var(--ff-subtle)]">{p.className}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">Proving Ground</h1>
        <p className="mt-3 max-w-2xl text-[15px] text-[var(--ff-muted)]">
          Hands-on time in a virtual data center, on a Quest headset in class. You rack and cable servers, swap parts and fix
          problems the way an IT tech does. Your instructor starts each job on your headset and confirms how it went.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold text-[#0F1E45]">1. The headset agreement</h2>
        {p.agreement ? (
          <Panel className="mt-3 flex items-start gap-3 p-4">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#27562A]" aria-hidden />
            <div>
              <p className="font-medium text-[#0F1E45]">You signed the headset agreement.</p>
              <p className="text-sm text-[var(--ff-muted)]">
                Signed as {p.agreement.signedName} on {formatDay(p.agreement.agreedAt)}.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--ff-muted)]">
                {XR_AGREEMENT_POINTS.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </Panel>
        ) : (
          <Panel className="mt-3 p-4">
            <p className="text-sm text-[var(--ff-muted)]">
              Before you&apos;re given a headset, read each point and tick it, then type your name to sign.
            </p>
            <form method="post" onSubmit={sign} className="mt-4 space-y-4">
              <ul className="space-y-2.5">
                {XR_AGREEMENT_POINTS.map((point, i) => (
                  <li key={point}>
                    <label className="flex cursor-pointer items-start gap-3 text-[15px] text-[#0F1E45]">
                      <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 shrink-0 accent-[var(--org-ink)]"
                        checked={ticked[i]}
                        onChange={(e) => setTicked((t) => t.map((v, j) => (j === i ? e.target.checked : v)))}
                      />
                      {point}
                    </label>
                  </li>
                ))}
              </ul>
              <Field label="Type your full name to sign" hint={memberName ? `For example: ${memberName}` : undefined}>
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
              {error && <Notice>{error}</Notice>}
              <Button type="submit" variant="primary" busy={busy} disabled={!allTicked || name.trim().length < 2}>
                Sign the agreement
              </Button>
            </form>
          </Panel>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold text-[#0F1E45]">2. Your headset</h2>
        <Panel className="mt-3 flex items-center gap-3 p-4">
          <Headset className="h-6 w-6 shrink-0 text-[var(--ff-subtle)]" aria-hidden />
          {p.headset ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#0F1E45]">You have {p.headset.name}.</span>
              {p.headset.online ? <Pill tone="good">On and ready</Pill> : <Pill>Headset is off</Pill>}
            </div>
          ) : (
            <p className="text-sm text-[var(--ff-muted)]">
              {p.agreement
                ? "Your instructor will give you a headset in class."
                : "Sign the agreement above first; then your instructor can give you a headset in class."}
            </p>
          )}
        </Panel>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-[#0F1E45]">3. Your results</h2>
        {p.results.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-[#C2CADD] px-4 py-6 text-center text-sm text-[var(--ff-muted)]">
            Nothing yet. Each job you do shows here once your instructor confirms it.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E4E8F2] rounded-lg border border-[#D5DBEA] bg-white ff-light">
            {p.results.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                <div>
                  <p className="font-medium text-[#0F1E45]">{scenarioLabel(r.module)}</p>
                  {r.result && <ResultSummary result={r.result} />}
                </div>
                <span className="text-sm text-[var(--ff-subtle)]">{formatDay(r.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
