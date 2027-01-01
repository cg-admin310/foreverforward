"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { confirmAdult, confirmBirthDate } from "@/lib/actions/travis-client";

/** Before the emailed page opens. Shows no name: the email may have gone astray. */
export function AdultGate() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Panel className="mx-auto max-w-lg p-6 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Welcome to Forever Forward.</h1>
      <p className="mt-2 text-[var(--ff-muted)]">
        This is your private page. You can tell us about yourself, pick a time to talk, and keep track of your next steps. Your case manager sees the intake you send.
      </p>
      <p className="mt-3 text-[var(--ff-muted)]">
        It&apos;s for adults. If you&apos;re under 18, or this email wasn&apos;t meant for you, close this page and let us know at hello@4everforward.net.
      </p>
      {error && <div className="mt-4"><Notice>{error}</Notice></div>}
      <Button
        size="lg"
        className="mt-6 w-full sm:w-auto"
        busy={busy}
        onClick={async () => {
          setBusy(true);
          const r = await confirmAdult();
          if (r.success) router.refresh();
          else {
            setError(r.error);
            setBusy(false);
          }
        }}
      >
        I&apos;m 18 or older. Open my page
      </Button>
    </Panel>
  );
}

export function BirthDateGate() {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Panel className="max-w-md p-6">
      <h2 className="text-lg font-semibold">First, your birth date.</h2>
      <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">This page is for adults in our programs, so we need it on file once.</p>
      <form method="post"
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const r = await confirmBirthDate(date);
          setBusy(false);
          if (r.success) router.refresh();
          else setError(r.error);
        }}
      >
        <Field label="Birth date">
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} autoComplete="bday" />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" busy={busy}>Continue</Button>
      </form>
    </Panel>
  );
}
