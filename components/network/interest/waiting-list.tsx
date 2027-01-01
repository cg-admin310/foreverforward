"use client";

// Manage > Classes: the people who asked to be in a class. Add someone to a
// class (they get the usual invitation) or take them off the list.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone, UserPlus, X } from "lucide-react";
import { addInterestToClass, removeInterest } from "@/lib/actions/network/interest";
import { attempt } from "@/lib/network/report-error";
import type { InterestRow } from "@/lib/network/interest";
import type { MyClass } from "@/lib/actions/network/classes";
import { Button, EmptyState, Field, Notice, Pill, formatDay, inputClass } from "@/components/network/ui";

export function WaitingList({ orgId, rows, classes }: { orgId: string; rows: InterestRow[]; classes: MyClass[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const waiting = rows.filter((r) => r.status === "waiting");

  const remove = async (r: InterestRow) => {
    if (!window.confirm(`Take ${r.fullName} off the waiting list?`)) return;
    setBusy(r.id);
    const res = await attempt(() => removeInterest(orgId, r.id));
    setBusy(null);
    if (!res.success) setMessage({ tone: "bad", text: res.error ?? "That didn't save. Try again." });
    else router.refresh();
  };

  if (waiting.length === 0) {
    return (
      <EmptyState
        icon={UserPlus}
        title="Nobody on the waiting list"
        body="When someone presses “Get on the list” on your site, they show up here. Add them to a class when it's set."
      />
    );
  }

  return (
    <div className="space-y-3">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <ul className="divide-y divide-[#E4E8F2] overflow-hidden rounded-xl border border-[#D5DBEA] bg-white ff-light">
        {waiting.map((r) => {
          const fits = classes.filter((c) => c.offeringId === r.offeringId && c.status !== "closed");
          return (
            <li key={r.id} className="px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0F1E45]">
                    {r.forTeen ? `${r.learnerFirstName} (teen)` : r.fullName}{" "}
                    <span className="font-normal text-[var(--ff-muted)]">· {r.courseTitle}</span>
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ff-muted)]">
                    {r.forTeen && <span>Parent: {r.fullName}</span>}
                    <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
                      <Mail className="h-3.5 w-3.5" aria-hidden />
                      {r.email}
                    </a>
                    {r.phone && (
                      <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
                        <Phone className="h-3.5 w-3.5" aria-hidden />
                        {r.phone}
                      </a>
                    )}
                    <span>Asked {formatDay(r.createdAt)}</span>
                    {r.className && <Pill>Wants {r.className}</Pill>}
                  </p>
                  {r.note && <p className="mt-1 text-sm text-[#33405F]">“{r.note}”</p>}
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => setOpen(open === r.id ? null : r.id)}>
                    <UserPlus className="h-4 w-4" aria-hidden />
                    Add to a class
                  </Button>
                  <Button size="sm" variant="ghost" busy={busy === r.id} onClick={() => remove(r)} aria-label={`Take ${r.fullName} off the list`}>
                    <X className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
              {open === r.id && (
                <AddPanel
                  orgId={orgId}
                  row={r}
                  classes={fits}
                  onDone={(text, ok) => {
                    setMessage({ tone: ok ? "good" : "bad", text });
                    if (ok) {
                      setOpen(null);
                      router.refresh();
                    }
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AddPanel({
  orgId,
  row,
  classes,
  onDone,
}: {
  orgId: string;
  row: InterestRow;
  classes: MyClass[];
  onDone: (text: string, ok: boolean) => void;
}) {
  const [classId, setClassId] = useState(
    (row.classId && classes.some((c) => c.id === row.classId) ? row.classId : classes[0]?.id) ?? ""
  );
  // For a teen, the class invitation goes to the teen's own email; a parent's OK is asked as usual.
  const [name, setName] = useState(row.forTeen ? row.learnerFirstName ?? "" : row.fullName);
  const [email, setEmail] = useState(row.forTeen ? "" : row.email);
  const [busy, setBusy] = useState(false);

  if (classes.length === 0) {
    return (
      <p className="mt-3 rounded-lg bg-[#F5F7FC] px-3 py-2 text-sm text-[var(--ff-muted)]">
        There&apos;s no open class for {row.courseTitle} yet. Start one under “Start a class” on this page, then add them.
      </p>
    );
  }

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await attempt(() => addInterestToClass(orgId, row.id, classId, { fullName: name, email }));
    setBusy(false);
    if (!res.success || !res.data) return onDone(res.error ?? "That didn't go through. Try again.", false);
    const ok = res.data.outcome !== "skipped";
    onDone(`${name}: ${res.data.note}`, ok);
  };

  return (
    <form method="post" onSubmit={add} className="mt-3 grid gap-3 rounded-lg bg-[#F5F7FC] p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <Field label="Class">
        <select className={inputClass} value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={row.forTeen ? "Teen's full name" : "Name"}>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label={row.forTeen ? "Teen's own email" : "Email"}>
        <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Button type="submit" size="sm" busy={busy}>
        Add and invite
      </Button>
    </form>
  );
}
