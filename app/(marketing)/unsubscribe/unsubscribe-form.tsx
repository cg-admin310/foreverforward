"use client";

import { useState, useTransition } from "react";
import { unsubscribe } from "@/lib/actions/unsubscribe";

export function UnsubscribeForm({ list, email, token, what }: { list: string; email: string; token: string; what: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <div role="status">
        <h2 className="text-2xl font-bold text-[#0F1E45] mb-3">You&apos;re unsubscribed.</h2>
        <p className="text-[var(--ff-muted)] leading-relaxed">
          <strong className="text-[#0F1E45]">{email}</strong> won&apos;t get {what} anymore. Emails about something you
          signed up for, like a class or an event, still come through.
        </p>
      </div>
    );
  }

  return (
    <form method="post"
      onSubmit={(ev) => {
        ev.preventDefault();
        setError(null);
        start(async () => {
          const res = await unsubscribe(list, email, token);
          if (res.success) setDone(true);
          else setError(res.error);
        });
      }}
    >
      <h2 className="text-2xl font-bold text-[#0F1E45] mb-3">Stop these emails?</h2>
      <p className="text-[var(--ff-muted)] leading-relaxed mb-6">
        <strong className="text-[#0F1E45]">{email}</strong> will stop getting {what}.
      </p>
      {error && (
        <p role="alert" className="mb-4 text-[#B42318]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center rounded-lg bg-[#F2A93B] px-6 py-3 font-bold text-[#0F1E45] hover:bg-[#e09a2c] disabled:opacity-60"
      >
        {pending ? "One moment…" : "Unsubscribe"}
      </button>
    </form>
  );
}
