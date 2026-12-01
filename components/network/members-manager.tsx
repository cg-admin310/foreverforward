"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { addMember, recordGuardianConsent, updateMembership, type RosterRow } from "@/lib/actions/network/membership";
import type { OrgMemberStatus, OrgRole } from "@/lib/network/types";
import { Avatar, Button, EmptyState, Field, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<OrgRole, string> = { admin: "Admin", instructor: "Instructor", member: "Member" };

export function MembersManager({
  orgId,
  rows,
  meId,
  joinMode,
}: {
  orgId: string;
  rows: RosterRow[];
  meId: string;
  joinMode: "open" | "approval";
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | OrgMemberStatus>("all");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const change = async (row: RosterRow, patch: { status?: OrgMemberStatus; role?: OrgRole }) => {
    setPendingId(row.membershipId);
    setError(null);
    const res = await updateMembership(orgId, row.membershipId, patch);
    setPendingId(null);
    if (!res.success) setError(res.error ?? "Could not update that member.");
    router.refresh();
  };

  const recordConsent = async (row: RosterRow) => {
    if (!window.confirm(`Record that ${row.name}'s parent or guardian gave consent (for example, a signed form) and let them in?`)) return;
    setPendingId(row.membershipId);
    setError(null);
    const res = await recordGuardianConsent(orgId, row.membershipId);
    setPendingId(null);
    if (!res.success) setError(res.error ?? "Could not record consent.");
    router.refresh();
  };

  const counts = {
    all: rows.length,
    active: rows.filter((r) => r.status === "active").length,
    pending: rows.filter((r) => r.status === "pending").length,
    disabled: rows.filter((r) => r.status === "disabled").length,
  };
  const q = query.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (filter === "all" || r.status === filter) &&
      (!q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
  );
  const filters: { id: "all" | OrgMemberStatus; label: string }[] = [
    { id: "all", label: `Everyone (${counts.all})` },
    { id: "active", label: `Active (${counts.active})` },
    ...(counts.pending > 0 || joinMode === "approval"
      ? [{ id: "pending" as const, label: `Waiting (${counts.pending})` }]
      : []),
    { id: "disabled", label: `Turned off (${counts.disabled})` },
  ];

  return (
    <div className="space-y-4">
      {error && <Notice>{error}</Notice>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-medium",
                filter === f.id
                  ? "border-[#1A1A1A] bg-[#1A1A1A] text-white"
                  : "border-[#D8D5CC] bg-white text-[#3F3F3A] hover:border-[#1A1A1A]/50"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          className={cn(inputClass, "ml-auto w-full py-2 sm:w-64")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email"
          aria-label="Search members"
        />
        <Button onClick={() => setAdding((v) => !v)} variant={adding ? "outline" : "accent"}>
          <UserPlus className="h-4 w-4" aria-hidden />
          Add a member
        </Button>
      </div>

      {adding && (
        <AddMemberForm
          orgId={orgId}
          onDone={() => {
            setAdding(false);
            router.refresh();
          }}
        />
      )}

      {shown.length === 0 ? (
        <EmptyState
          title={rows.length === 0 ? "No members yet" : "Nobody matches"}
          body={
            rows.length === 0
              ? "Share your sign-up link from the Overview tab, or add someone yourself."
              : "Try a different search or filter."
          }
        />
      ) : (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-[#E4E1D8] text-sm text-[#6F6B61]">
                <th className="px-4 py-3 font-medium sm:px-5">Member</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Courses</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 text-right font-medium sm:px-5">Access</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const self = r.memberId === meId;
                const busy = pendingId === r.membershipId;
                return (
                  <tr key={r.membershipId} className="border-b border-[#EFEDE6] last:border-0">
                    <td className="px-4 py-3 sm:px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} size={34} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {r.name} {self && <span className="font-normal text-[#6F6B61]">(you)</span>}
                          </p>
                          <p className="truncate text-sm text-[#5C594F]">{r.email}</p>
                          {r.minor && (
                            <p className="mt-0.5 text-xs text-[#5C594F]">
                              Under 18
                              {r.guardian &&
                                (r.guardian.status === "confirmed"
                                  ? ", guardian agreed"
                                  : r.guardian.status === "declined"
                                    ? `, guardian (${r.guardian.email}) said no`
                                    : `, waiting on ${r.guardian.email}`)}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        className="rounded-md border border-[#D8D5CC] bg-white px-2 py-1.5 text-sm disabled:opacity-60"
                        value={r.role}
                        disabled={self || busy}
                        onChange={(e) => change(r, { role: e.target.value as OrgRole })}
                        aria-label={`Role for ${r.name}`}
                      >
                        {(Object.keys(ROLE_LABEL) as OrgRole[]).map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABEL[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-[#3F3F3A]">
                      {r.courseCount === 0 ? "None yet" : `${r.completedCount} of ${r.courseCount} finished`}
                    </td>
                    <td className="px-4 py-3 text-sm text-[#5C594F]">
                      {new Date(r.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3 sm:px-5">
                      <div className="flex items-center justify-end gap-2">
                        {r.status === "pending" && r.guardian && r.guardian.status !== "confirmed" ? (
                          <>
                            <Pill tone="warn">{r.guardian.status === "declined" ? "Guardian said no" : "Waiting on guardian"}</Pill>
                            <Button size="sm" variant="outline" busy={busy} onClick={() => recordConsent(r)}>
                              Record consent
                            </Button>
                          </>
                        ) : r.status === "pending" ? (
                          <>
                            <Pill tone="warn">Waiting</Pill>
                            <Button size="sm" busy={busy} onClick={() => change(r, { status: "active" })}>
                              Approve
                            </Button>
                            <Button size="sm" variant="ghost" disabled={busy} onClick={() => change(r, { status: "disabled" })}>
                              Decline
                            </Button>
                          </>
                        ) : r.status === "active" ? (
                          <>
                            <Pill tone="good">Active</Pill>
                            {!self && (
                              <Button size="sm" variant="outline" busy={busy} onClick={() => change(r, { status: "disabled" })}>
                                Turn off
                              </Button>
                            )}
                          </>
                        ) : (
                          <>
                            <Pill tone="bad">Turned off</Pill>
                            <Button size="sm" variant="outline" busy={busy} onClick={() => change(r, { status: "active" })}>
                              Turn on
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}
      <p className="text-sm text-[#6F6B61]">
        Turning a member off keeps their account, posts, and course progress. They just can&apos;t get in until you
        turn them back on.
      </p>
    </div>
  );
}

function AddMemberForm({ orgId, onDone }: { orgId: string; onDone: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await addMember(orgId, { fullName, email, role });
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not add that person.");
      return;
    }
    setInviteLink(res.data.inviteLink ?? null);
    setDone(
      res.data.inviteLink
        ? `${fullName || email} is added, but we couldn't email their invite just now. Copy this link and send it to them yourself. It works once, so send it soon.`
        : res.data.created
          ? `We emailed ${email} an invite with a link to set their password. They're a member as soon as they do.`
          : `${fullName || email} already had a network account, so they were added with their existing sign-in.`
    );
  };

  const copy = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (done) {
    return (
      <Panel className="space-y-3 p-5">
        <Notice tone={inviteLink ? "warn" : "good"}>{done}</Notice>
        {inviteLink && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              className={`${inputClass} min-w-0 flex-1 font-mono text-xs`}
              value={inviteLink}
              readOnly
              aria-label={`Invite link for ${fullName || email}`}
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button onClick={copy}>{copied ? "Copied" : "Copy link"}</Button>
          </div>
        )}
        <Button variant="outline" onClick={onDone}>
          Done
        </Button>
      </Panel>
    );
  }

  return (
    <Panel className="p-5">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="sm:col-span-2">
            <Notice>{error}</Notice>
          </div>
        )}
        <Field label="Name">
          <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </Field>
        <Field label="Email">
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Role" hint="Instructors can build courses and post events. Admins can also manage members and branding.">
          <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as OrgRole)}>
            <option value="member">Member</option>
            <option value="instructor">Instructor</option>
            <option value="admin">Admin</option>
          </select>
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <p className="text-sm text-[#5C594F]">New people get an email with a link to set their own password.</p>
          <Button type="submit" busy={busy}>
            Add and invite
          </Button>
        </div>
      </form>
    </Panel>
  );
}
