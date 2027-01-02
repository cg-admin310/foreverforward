"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RecordEmpty, recordCard, recordTag } from "@/components/admin/record-page";
import { useConfirm } from "@/components/network/ui";
import { Button } from "@/components/ui/button";
import type { ListResult } from "@/lib/actions/resources";
import { removeWorker, saveWorker, type WorkerInput } from "@/lib/actions/workforce";
import { AVAILABILITY } from "@/lib/staff/lists";

export interface WorkerRow {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  skills: string[] | null;
  certifications: string[] | null;
  availability_status: string | null;
  total_hours_worked: number | null;
  /** Client work they are on right now, in words. */
  working: string[];
}

const BLANK: WorkerInput = { full_name: "", email: "", phone: "", certifications: "", skills: "", availability_status: "available" };
const DROPPED = "That didn't go through. Check your connection, then load the page again to see where things stand.";
const field = "w-full rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]";

export function WorkforceDesk({ rows }: { rows: WorkerRow[] }) {
  const router = useRouter();
  const [confirm, confirmDialog] = useConfirm();
  const [editing, setEditing] = useState<{ id: string | null; form: WorkerInput } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<ListResult | null>(null);

  const run = async (key: string, work: () => Promise<ListResult>): Promise<boolean> => {
    setBusy(key);
    setNote(null);
    let ok = false;
    try {
      const res = await work();
      setNote(res);
      ok = res.ok;
    } catch {
      setNote({ ok: false, message: DROPPED });
    }
    setBusy(null);
    router.refresh();
    return ok;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (await run("save", () => saveWorker(editing.id, editing.form))) setEditing(null);
  };

  const remove = async (row: WorkerRow) => {
    if (!(await confirm({ title: `Take ${row.full_name} out of the pool?`, body: "They stop showing here. Their record and hours are kept.", confirmLabel: "Take them out", tone: "danger" }))) return;
    await run(row.id, () => removeWorker(row.id));
  };

  const set = (key: keyof WorkerInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setEditing((now) => (now ? { ...now, form: { ...now.form, [key]: e.target.value } } : now));
  const input = (key: keyof WorkerInput, label: string, more?: { type?: string; required?: boolean; max?: number }) => (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-[var(--ff-muted)]">{label}</span>
      <input className={field} type={more?.type ?? "text"} value={editing!.form[key]} onChange={set(key)} required={more?.required} maxLength={more?.max ?? 300} autoComplete="off" />
    </label>
  );

  return (
    <div className="space-y-4">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ff-muted)]">
          {rows.length} in the pool, {rows.filter((r) => r.availability_status === "available").length} available.
        </p>
        {!editing && (
          <Button size="sm" onClick={() => setEditing({ id: null, form: BLANK })}>
            Add a person
          </Button>
        )}
      </div>

      {note && (
        <p role={note.ok ? "status" : "alert"} className={`rounded-xl border px-4 py-3 text-sm ${note.ok ? "border-[#1F7A4D]/30 bg-[#EDF7F1] text-[#14532D]" : "border-[#B42318]/30 bg-[#FEF3F2] text-[#B42318]"}`}>
          {note.message}
        </p>
      )}

      {editing && (
        <form onSubmit={save} className={`${recordCard} space-y-4 p-5`}>
          <h2 className="font-semibold text-[#0F1E45]">{editing.id ? "Change this person" : "Add a person"}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {input("full_name", "Name", { required: true, max: 160 })}
            {input("email", "Email", { type: "email", required: true, max: 200 })}
            {input("phone", "Phone", { type: "tel", max: 40 })}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {input("certifications", "Certifications, with commas between")}
            {input("skills", "Skills, with commas between")}
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--ff-muted)]">Can they take work?</span>
              <select className={field} value={editing.form.availability_status} onChange={set("availability_status")} required>
                {AVAILABILITY.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy === "save"}>
              {busy === "save" ? "Saving…" : "Save"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)} disabled={busy === "save"}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {rows.length === 0 ? (
        <RecordEmpty title="No one in the workforce pool yet">Add graduates and technicians who are ready for client work.</RecordEmpty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const tags = [...(row.certifications ?? []), ...(row.skills ?? [])];
            return (
              <li key={row.id} className={`${recordCard} flex flex-col gap-3 p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-[#0F1E45]">{row.full_name}</h2>
                  <span className={recordTag}>{AVAILABILITY.find((a) => a.key === row.availability_status)?.name ?? row.availability_status ?? "Not set"}</span>
                </div>
                <div className="space-y-1 text-sm">
                  {row.email && (
                    <a href={`mailto:${row.email}`} className="block break-all text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.email}
                    </a>
                  )}
                  {row.phone && (
                    <a href={`tel:${row.phone}`} className="block text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.phone}
                    </a>
                  )}
                </div>
                {tags.length > 0 && <p className="text-sm text-[var(--ff-muted)]">{tags.join(", ")}</p>}
                {row.working.map((w) => (
                  <p key={w} className="text-sm text-[#0F1E45]">
                    {w}
                  </p>
                ))}
                <p className="text-sm text-[var(--ff-subtle)]">{row.total_hours_worked ?? 0} hours on record</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy === row.id}
                    onClick={() => {
                      setNote(null);
                      setEditing({ id: row.id, form: { full_name: row.full_name, email: row.email ?? "", phone: row.phone ?? "", certifications: (row.certifications ?? []).join(", "), skills: (row.skills ?? []).join(", "), availability_status: row.availability_status ?? "available" } });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Change
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy === row.id} onClick={() => remove(row)}>
                    Take out of the pool
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
