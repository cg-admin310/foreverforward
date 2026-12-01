"use client";

import { useState } from "react";
import { joinClassByCode } from "@/lib/actions/network/learning";
import { attempt } from "@/lib/network/report-error";
import { CLASS_CODE_COOKIE } from "@/lib/network/class-invite";
import { orgPath } from "@/lib/network/constants";
import { Button, Notice, Panel } from "@/components/network/ui";

function forget(slug: string) {
  try {
    document.cookie = `${CLASS_CODE_COOKIE}=; Max-Age=0; Path=${orgPath(slug)}; SameSite=Lax`;
  } catch {
    // Nothing to clear.
  }
}

/** Offers to put a new member into the class whose code they arrived with. */
export function ClassInvite({ slug, orgId, code }: { slug: string; orgId: string; code: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await attempt(() => joinClassByCode(orgId, code));
      if (!res.success || !res.data) {
        setError(res.error ?? "That didn't work. Check your connection and try again.");
        return;
      }
      forget(slug);
      window.location.assign(orgPath(slug, `learn/${res.data.enrollmentId}`));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="mb-5 space-y-3 p-5">
      <p className="font-semibold">You were invited to a class</p>
      <p className="text-[15px] text-[var(--ff-muted)]">
        Your class code is <span className="font-mono font-semibold text-[#0F1E45]">{code}</span>. Join the class to learn
        with your group and your instructor.
      </p>
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button onClick={join} busy={busy}>
          Join the class
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            forget(slug);
            setHidden(true);
          }}
        >
          Not now
        </Button>
      </div>
    </Panel>
  );
}
