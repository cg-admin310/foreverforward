"use client";

import { useState } from "react";
import { respondAsGuardian } from "@/lib/actions/network/membership";
import { Button, Notice } from "@/components/network/ui";

export function GuardianDecision({ token, firstName, orgName, setUpAt }: { token: string; firstName: string; orgName: string; /** Where saying yes takes a parent account. */ setUpAt?: string }) {
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [result, setResult] = useState<"confirmed" | "declined" | null>(null);
  const [orgApprovesNext, setOrgApprovesNext] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decide = async (agree: boolean) => {
    setBusy(agree ? "yes" : "no");
    setError(null);
    const res = await respondAsGuardian(token, agree);
    setBusy(null);
    if (!res.success || !res.data) return setError(res.error ?? "That didn't go through. Try again.");
    setResult(res.data.status);
    setOrgApprovesNext(res.data.memberAccess === "pending");
  };

  if (result === "confirmed") {
    return (
      <Notice tone="good">
        {orgApprovesNext
          ? `Thank you. Next, ${orgName} approves each new member; ${firstName} can get in once they do. You can close this page.`
          : `Thank you. ${firstName} can get into ${orgName} now, and we've emailed them to say so. You can close this page.`}
      </Notice>
    );
  }
  if (result === "declined") {
    return <Notice tone="warn">Got it. {firstName}&apos;s request won&apos;t go through. You can close this page.</Notice>;
  }
  return (
    <div className="space-y-3">
      {error && <Notice>{error}</Notice>}
      {setUpAt ? (
        <a href={setUpAt} className="flex min-h-12 w-full items-center justify-center rounded-lg bg-[#0F1E45] px-5 font-semibold text-white">
          Set up my account and say yes
        </a>
      ) : (
        <Button size="lg" className="w-full" busy={busy === "yes"} disabled={!!busy} onClick={() => decide(true)}>
          Yes, {firstName} can join
        </Button>
      )}
      <Button size="lg" variant="outline" className="w-full" busy={busy === "no"} disabled={!!busy} onClick={() => decide(false)}>
        No, don&apos;t let them in
      </Button>
    </div>
  );
}
