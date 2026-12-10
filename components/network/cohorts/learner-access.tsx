"use client";

// For a learner who can't get in yet: why, and what the person running the
// class can do about it (send the invite again, or nudge their guardian).

import { useState } from "react";
import { resendClassGuardianEmail, resendClassInvite } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import type { LearnerRow } from "@/lib/network/cohorts";
import { Button, Notice, inputClass } from "@/components/network/ui";

type Busy = "invite" | "invite-link" | "guardian" | "guardian" | null;

export function LearnerAccess({ orgId, classId, learner }: { orgId: string; classId: string; learner: LearnerRow }) {
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  // A link the clipboard wouldn't take, shown to copy by hand.
  const [shown, setShown] = useState<string | null>(null);
  const first = learner.name.split(/\s+/)[0] || "them";
  const reason = learner.waiting;
  if (!reason || reason === "off" || reason === "approval" || reason === "guardian_declined") return null;

  const copy = async (link: string, what: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setShown(null);
      setMessage({ tone: "good", text: `${what} copied. It works once, so send it only to ${first}.` });
    } catch {
      setShown(link);
      setMessage({ tone: "good", text: `Copy ${what.toLowerCase()} below. It works once.` });
    }
  };

  const run = async (kind: Busy) => {
    setBusy(kind);
    setMessage(null);
    setShown(null);
    if (kind === "invite" || kind === "invite-link") {
      const res = await attempt(() => resendClassInvite(orgId, classId, learner.enrollmentId, kind === "invite" ? "email" : "link"));
      setBusy(null);
      if (!res.success || !res.data) {
        setMessage({ tone: "bad", text: res.error ?? "That didn't go through. Check your connection and try again." });
        return;
      }
      if (res.data.emailed) {
        setMessage({ tone: "good", text: `Sent. ${first} gets an email with a link to set a password and get in.` });
        return;
      }
      if (res.data.link) {
        if (kind === "invite") setMessage({ tone: "good", text: "The email couldn't go out, so here's a link to send another way." });
        await copy(res.data.link, "Invite link");
      }
      return;
    }
    if (kind === "guardian") {
      const res = await attempt(() => resendClassGuardianEmail(orgId, classId, learner.enrollmentId));
      setBusy(null);
      setMessage(
        res.success
          ? { tone: "good", text: `Sent. ${first}'s parent or guardian gets a fresh email to say yes or no.` }
          : { tone: "bad", text: res.error ?? "That didn't go through. Check your connection and try again." }
      );
      return;
    }
    // The guardian's yes/no link goes only to the guardian (by email), never to staff:
    // whoever opens it can answer for the parent.
  };

  return (
    <div className="mt-1.5 max-w-xs space-y-1.5 whitespace-normal">
      <div className="flex flex-wrap gap-1">
        {(reason === "invite" || reason === "details") && (
          <>
            <Button variant="outline" size="sm" busy={busy === "invite"} disabled={!!busy} onClick={() => run("invite")}>
              Resend invite
            </Button>
            {learner.neverSignedIn && (
              <Button variant="ghost" size="sm" busy={busy === "invite-link"} disabled={!!busy} onClick={() => run("invite-link")}>
                Copy link
              </Button>
            )}
          </>
        )}
        {reason === "guardian" && (
          <>
            <Button variant="outline" size="sm" busy={busy === "guardian"} disabled={!!busy} onClick={() => run("guardian")}>
              Resend guardian email
            </Button>
          </>
        )}
      </div>
      {reason === "details" && (
        <p className="text-xs text-[var(--ff-subtle)]">They signed in but still need to add a birth date{" "}
          (and a guardian, if under 18). Ask them to sign in again.</p>
      )}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {shown && (
        <input
          className={inputClass}
          readOnly
          value={shown}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link to copy"
        />
      )}
    </div>
  );
}
