"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { enroll } from "@/lib/actions/network/learning";
import { orgPath } from "@/lib/network/constants";
import { Button, Notice } from "@/components/network/ui";

export function EnrollButton({
  orgId,
  offeringId,
  slug,
  paid,
}: {
  orgId: string;
  offeringId: string;
  slug: string;
  paid: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    setBusy(true);
    setError(null);
    const res = await enroll(orgId, offeringId);
    if (!res.success || !res.data) {
      setError(res.error ?? "We couldn't sign you up. Try again.");
      setBusy(false);
      return;
    }
    if (res.data.access === "active") router.push(orgPath(slug, `learn/${res.data.enrollmentId}`));
    else router.refresh();
  };

  return (
    <div className="mt-5 space-y-3">
      {error && <Notice>{error}</Notice>}
      <Button size="lg" busy={busy} onClick={go} className="w-full">
        {paid ? "Sign me up" : "Start the course"}
      </Button>
    </div>
  );
}
