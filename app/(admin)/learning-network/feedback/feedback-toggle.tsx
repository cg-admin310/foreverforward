"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setCourseStepFeedback } from "@/lib/actions/network/outcomes";
import { attempt, SAVE_FAILED } from "@/lib/network/report-error";

/** Staff switch: ask "Was this step clear?" in one course. */
export function FeedbackToggle({ courseId, title, enabled }: { courseId: string; title: string; enabled: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flip = async () => {
    const next = !on;
    setBusy(true);
    setError(null);
    setOn(next);
    const res = await attempt(() => setCourseStepFeedback(courseId, next));
    setBusy(false);
    if (!res.success) {
      setOn(!next);
      setError(res.error ?? SAVE_FAILED);
      return;
    }
    router.refresh();
  };

  return (
    <div className="flex items-center gap-3">
      {error && (
        <span role="alert" className="text-sm text-[#96291A]">
          {error}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`Ask "Was this step clear?" in ${title}`}
        disabled={busy}
        onClick={flip}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
          on ? "bg-[#0F1E45] ff-dark" : "bg-[#C2CADD]"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white ff-light shadow transition-transform ${on ? "translate-x-5" : "translate-x-0.5"}`}
        />
      </button>
      <span className="w-8 text-sm text-[var(--ff-muted)]">{on ? "On" : "Off"}</span>
    </div>
  );
}
