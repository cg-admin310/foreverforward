"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RecordEmpty, recordCard, recordTag } from "@/components/admin/record-page";
import { useConfirm } from "@/components/network/ui";
import { Button } from "@/components/ui/button";
import { removeResource, saveResource, setResourceChecked, type ListResult, type ResourceInput } from "@/lib/actions/resources";
import { RESOURCE_KINDS } from "@/lib/staff/lists";

export interface ResourceRow extends Record<keyof ResourceInput, string | null> {
  id: string;
  is_verified: boolean | null;
  /** When it was last checked, as a date to show. */
  checkedOn: string | null;
}

const BLANK: ResourceInput = { name: "", category: "", description: "", contact_name: "", contact_phone: "", contact_email: "", website: "", address_line1: "", city: "", state: "CA", zip_code: "", hours_of_operation: "", eligibility_requirements: "" };
const DROPPED = "That didn't go through. Check your connection, then load the page again to see where things stand.";
const field = "w-full rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]";
const kindName = (key: string | null) => RESOURCE_KINDS.find((k) => k.key === key)?.name ?? key ?? "Other";
/** Only real web addresses become links. */
const webLink = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null);

export function ResourceDesk({ rows }: { rows: ResourceRow[] }) {
  const router = useRouter();
  const [confirm, confirmDialog] = useConfirm();
  const [kind, setKind] = useState("all");
  const [editing, setEditing] = useState<{ id: string | null; form: ResourceInput } | null>(null);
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
    if (await run("save", () => saveResource(editing.id, editing.form))) setEditing(null);
  };

  const remove = async (row: ResourceRow) => {
    if (!(await confirm({ title: `Take ${row.name} off the list?`, body: "Staff and Travis stop seeing it. The record is kept, so it can be put back.", confirmLabel: "Take it off", tone: "danger" }))) return;
    await run(row.id, () => removeResource(row.id));
  };

  const set = (key: keyof ResourceInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setEditing((now) => (now ? { ...now, form: { ...now.form, [key]: e.target.value } } : now));
  const input = (key: keyof ResourceInput, label: string, more?: { type?: string; required?: boolean; max?: number }) => (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-[var(--ff-muted)]">{label}</span>
      <input className={field} type={more?.type ?? "text"} value={editing!.form[key]} onChange={set(key)} required={more?.required} maxLength={more?.max ?? 200} autoComplete="off" />
    </label>
  );

  const shown = kind === "all" ? rows : rows.filter((r) => r.category === kind);
  const unchecked = rows.filter((r) => !r.is_verified).length;

  return (
    <div className="space-y-4">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ key: "all", name: "All" }, ...RESOURCE_KINDS].map((k) => {
            const count = k.key === "all" ? rows.length : rows.filter((r) => r.category === k.key).length;
            if (k.key !== "all" && count === 0) return null;
            return (
              <button key={k.key} type="button" onClick={() => setKind(k.key)} aria-pressed={kind === k.key} className={`rounded-full border px-3 py-1 text-sm font-medium ${kind === k.key ? "border-[#0F1E45] bg-[#0F1E45] text-white" : "border-[#CBD2E3] bg-white text-[var(--ff-muted)] hover:border-[#0F1E45]"}`}>
                {k.name} {count}
              </button>
            );
          })}
        </div>
        {!editing && (
          <Button size="sm" onClick={() => setEditing({ id: null, form: BLANK })}>
            Add a place
          </Button>
        )}
      </div>

      {unchecked > 0 && <p className="text-sm text-[var(--ff-muted)]">{unchecked} not checked yet. Call to confirm the details, then mark it checked.</p>}

      {note && (
        <p role={note.ok ? "status" : "alert"} className={`rounded-xl border px-4 py-3 text-sm ${note.ok ? "border-[#1F7A4D]/30 bg-[#EDF7F1] text-[#14532D]" : "border-[#B42318]/30 bg-[#FEF3F2] text-[#B42318]"}`}>
          {note.message}
        </p>
      )}

      {editing && (
        <form onSubmit={save} className={`${recordCard} space-y-4 p-5`}>
          <h2 className="font-semibold text-[#0F1E45]">{editing.id ? "Change this place" : "Add a place"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {input("name", "Name of the place", { required: true, max: 160 })}
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--ff-muted)]">Kind of help</span>
              <select className={field} value={editing.form.category} onChange={set("category")} required>
                <option value="">Pick one</option>
                {RESOURCE_KINDS.map((k) => (
                  <option key={k.key} value={k.key}>
                    {k.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--ff-muted)]">What they do</span>
            <textarea className={field} rows={2} value={editing.form.description} onChange={set("description")} maxLength={1200} />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            {input("contact_name", "Who to ask for")}
            {input("contact_phone", "Phone", { type: "tel", max: 40 })}
            {input("contact_email", "Email", { type: "email" })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {input("website", "Website (starts with https://)", { max: 300 })}
            {input("hours_of_operation", "Hours")}
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">{input("address_line1", "Street address")}</div>
            {input("city", "City", { max: 100 })}
            <div className="grid grid-cols-2 gap-2">
              {input("state", "State", { max: 2 })}
              {input("zip_code", "ZIP", { max: 10 })}
            </div>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--ff-muted)]">Who can use it</span>
            <textarea className={field} rows={2} value={editing.form.eligibility_requirements} onChange={set("eligibility_requirements")} maxLength={600} />
          </label>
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
        <RecordEmpty title="No places saved yet">Add the food banks, housing help and other places you send families. Travis uses this list too.</RecordEmpty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((row) => {
            const place = [row.address_line1, row.city, [row.state, row.zip_code].filter(Boolean).join(" ")].filter(Boolean).join(", ");
            const site = webLink(row.website);
            return (
              <li key={row.id} className={`${recordCard} flex flex-col gap-3 p-4 text-sm`}>
                <div>
                  <h2 className="text-base font-semibold text-[#0F1E45]">{row.name}</h2>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <span className={recordTag}>{kindName(row.category)}</span>
                    <span className={row.is_verified ? recordTag : "inline-flex rounded-full bg-[#FEF4E2] px-2 py-0.5 text-xs font-medium text-[#8A5A00]"}>{row.is_verified ? `Checked${row.checkedOn ? ` ${row.checkedOn}` : ""}` : "Not checked yet"}</span>
                  </div>
                </div>
                {row.description && <p className="text-[var(--ff-muted)]">{row.description}</p>}
                <div className="space-y-1 text-[var(--ff-muted)]">
                  {row.contact_name && <p>{row.contact_name}</p>}
                  {place && <p>{place}</p>}
                  {row.hours_of_operation && <p>Hours: {row.hours_of_operation}</p>}
                  {row.contact_phone && (
                    <a href={`tel:${row.contact_phone}`} className="block text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.contact_phone}
                    </a>
                  )}
                  {row.contact_email && (
                    <a href={`mailto:${row.contact_email}`} className="block break-all text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.contact_email}
                    </a>
                  )}
                  {site && (
                    <a href={site} target="_blank" rel="noopener noreferrer" className="block text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      Website
                    </a>
                  )}
                </div>
                {row.eligibility_requirements && <p className="text-[var(--ff-muted)]">Who can use it: {row.eligibility_requirements}</p>}
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" disabled={busy === row.id} onClick={() => run(row.id, () => setResourceChecked(row.id, !row.is_verified))}>
                    {row.is_verified ? "Mark not checked" : "Mark checked"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy === row.id}
                    onClick={() => {
                      const form = { ...BLANK };
                      for (const k of Object.keys(BLANK) as (keyof ResourceInput)[]) form[k] = row[k] ?? "";
                      setNote(null);
                      setEditing({ id: row.id, form });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Change
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy === row.id} onClick={() => remove(row)}>
                    Take off the list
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
