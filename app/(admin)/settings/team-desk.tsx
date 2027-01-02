"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { recordCard, recordTag } from "@/components/admin/record-page";
import { useConfirm } from "@/components/network/ui";
import { Button } from "@/components/ui/button";
import { addStaff, sendStaffLink, setStaffLogin, setStaffRole, type TeamResult } from "@/lib/actions/staff-team";

export interface TeamMember {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  is_active: boolean | null;
  /** Shown as a date, or "Never". Null when the sign-in record didn't load. */
  lastSignIn: string | null;
}

interface Props {
  team: TeamMember[];
  meId: string;
  /** Role key, its name, and the pages it opens. */
  roles: { key: string; name: string; opens: string[] }[];
}

const DROPPED = "That didn't go through. Check your connection, then load the page again to see where things stand.";
const input = "w-full rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]";

export function TeamDesk({ team, meId, roles }: Props) {
  const router = useRouter();
  const [confirm, confirmDialog] = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<(TeamResult & { copied?: boolean }) | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "" });

  const nameOf = (key: string) => roles.find((r) => r.key === key)?.name ?? key;
  const who = (m: TeamMember) => m.full_name || m.email;

  /** Runs one change, says what happened, and reloads the list either way. */
  const run = async (key: string, work: () => Promise<TeamResult>): Promise<boolean> => {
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

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.role) return setNote({ ok: false, message: "Pick a role." });
    const role = roles.find((r) => r.key === form.role)!;
    if (
      !(await confirm({
        title: `Add ${form.name.trim() || "this person"} as ${role.name}?`,
        body: `They will be able to open: ${role.opens.join(", ")}. We email ${form.email.trim()} a link to set a password.`,
        confirmLabel: "Add them",
      }))
    )
      return;
    if (await run("add", () => addStaff(form))) {
      setForm({ name: "", email: "", role: "" });
      setAdding(false);
    }
  };

  const changeRole = async (m: TeamMember, role: string) => {
    if (role === m.role) return;
    const to = roles.find((r) => r.key === role)!;
    if (
      !(await confirm({
        title: `Make ${who(m)} ${to.name}?`,
        body: `They are ${nameOf(m.role)} now. As ${to.name} they will be able to open: ${to.opens.join(", ")}.`,
        confirmLabel: "Change the role",
        tone: role === "super_admin" ? "danger" : undefined,
      }))
    )
      return;
    await run(m.id, () => setStaffRole(m.id, role));
  };

  const toggle = async (m: TeamMember) => {
    const turningOff = m.is_active !== false;
    if (
      turningOff &&
      !(await confirm({
        title: `Turn off ${who(m)}'s login?`,
        body: "They can't open the staff area from their next click. Nothing of theirs is deleted, and any cases they hold stay in their name. You can turn it back on.",
        confirmLabel: "Turn it off",
        tone: "danger",
      }))
    )
      return;
    await run(m.id, () => setStaffLogin(m.id, !turningOff));
  };

  const copy = async () => {
    if (!note?.link) return;
    try {
      await navigator.clipboard.writeText(note.link);
      setNote({ ...note, copied: true });
    } catch {
      // The link stays on screen to copy by hand.
    }
  };

  return (
    <section className="space-y-3" aria-labelledby="team-heading">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="team-heading" className="font-semibold text-[#0F1E45]">
          Staff team
        </h2>
        {!adding && (
          <Button size="sm" onClick={() => setAdding(true)}>
            Add a staff member
          </Button>
        )}
      </div>

      {note && (
        <div role={note.ok && !note.link ? "status" : "alert"} className={`rounded-xl border px-4 py-3 text-sm ${!note.ok ? "border-[#B42318]/30 bg-[#FEF3F2] text-[#B42318]" : note.link ? "border-[#F2A93B]/50 bg-[#FEF4E2] text-[#6B4500]" : "border-[#1F7A4D]/30 bg-[#EDF7F1] text-[#14532D]"}`}>
          <p>{note.message}</p>
          {note.link && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded bg-white px-2 py-1 text-xs text-[#0F1E45]">{note.link}</code>
              <Button size="sm" variant="outline" onClick={copy}>
                {note.copied ? "Copied" : "Copy the link"}
              </Button>
            </div>
          )}
        </div>
      )}

      {adding && (
        <form onSubmit={add} className={`${recordCard} space-y-4 p-5`}>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--ff-muted)]">Name</span>
              <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} autoComplete="off" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--ff-muted)]">Work email</span>
              <input className={input} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="off" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--ff-muted)]">Role</span>
              <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required>
                <option value="">Pick one</option>
                {roles.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {form.role && (
            <p className="text-sm text-[var(--ff-muted)]">
              <span className="font-medium text-[#0F1E45]">{nameOf(form.role)}</span> can open: {roles.find((r) => r.key === form.role)!.opens.join(", ")}.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy === "add"}>
              {busy === "add" ? "Adding…" : "Add them"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setAdding(false)} disabled={busy === "add"}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className={`${recordCard} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#CBD2E3] bg-[#F5F7FC] text-[var(--ff-muted)]">
            <tr>
              {["Name", "Role", "Login", "Last signed in", ""].map((h, i) => (
                <th key={i} scope="col" className="px-4 py-3 font-semibold">
                  {h || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#CBD2E3]">
            {team.map((m) => {
              const me = m.id === meId;
              const off = m.is_active === false;
              return (
                <tr key={m.id} className={off ? "bg-[#F5F7FC]" : undefined}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0F1E45]">
                      {m.full_name || "No name set"}
                      {me && <span className="ml-2 text-xs font-normal text-[var(--ff-subtle)]">(you)</span>}
                    </p>
                    <p className="text-xs text-[var(--ff-subtle)]">{m.email}</p>
                  </td>
                  <td className="px-4 py-3 text-[var(--ff-muted)]">
                    {me ? (
                      nameOf(m.role)
                    ) : (
                      <select aria-label={`Role for ${who(m)}`} className={`${input} min-w-40`} value={m.role} disabled={busy === m.id} onChange={(e) => changeRole(m, e.target.value)}>
                        {roles.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={off ? "inline-flex rounded-full bg-[#FEF3F2] px-2 py-0.5 text-xs font-medium text-[#B42318]" : recordTag}>{off ? "Turned off" : "On"}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[var(--ff-muted)]">{m.lastSignIn ?? "Didn't load"}</td>
                  <td className="px-4 py-3">
                    {!me && (
                      <div className="flex flex-wrap justify-end gap-2">
                        {!off && (
                          <Button size="sm" variant="outline" disabled={busy === m.id} onClick={() => run(m.id, () => sendStaffLink(m.id))}>
                            Send a password link
                          </Button>
                        )}
                        <Button size="sm" variant="outline" disabled={busy === m.id} onClick={() => toggle(m)}>
                          {off ? "Turn login on" : "Turn login off"}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-[var(--ff-subtle)]">You can&apos;t change your own role or turn off your own login, and the last admin can&apos;t be removed. That keeps the team from locking itself out.</p>
    </section>
  );
}
