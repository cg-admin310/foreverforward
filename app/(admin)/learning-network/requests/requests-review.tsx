"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { decideOrgRequest } from "@/lib/actions/network/org-requests";
import { attempt } from "@/lib/network/report-error";
import { orgPath, slugify } from "@/lib/network/constants";
import type { NetOrgRequest } from "@/lib/network/types";
import { LEAD_LABEL, requestCourseTitle } from "@/lib/network/org-requests";
import { Button, EmptyState, Notice, PageHeader, Panel, Pill, inputClass } from "@/components/network/ui";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function RequestsReview({ rows, error }: { rows: NetOrgRequest[]; error: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [slugs, setSlugs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: "good" | "bad" | "warn"; text: string; link?: string } | null>(null);

  const decide = async (row: NetOrgRequest, decision: "approved" | "declined") => {
    // Declining emails them right away, so make sure it was meant.
    if (decision === "declined" && !window.confirm(`Decline ${row.org_name}? We email ${row.contact_email} right away to say so.`)) return;
    setBusy(row.id);
    setNotice(null);
    try {
      const res = await attempt(() => decideOrgRequest(row.id, decision, { slug: slugs[row.id] }));
      if (!res.success) {
        setNotice({ tone: "bad", text: res.error ?? "That didn't save. Check your connection and try again." });
        return;
      }
      if (decision === "declined") {
        setNotice({
          tone: "good",
          text: res.data?.emailed
            ? `Declined ${row.org_name}. We emailed ${row.contact_email} to say so. Write to them if you want to say why.`
            : `Declined ${row.org_name}. The email to ${row.contact_email} didn't go out, so let them know yourself.`,
        });
      } else if (res.data?.stillNew) {
        setNotice({
          tone: "warn",
          text: `${row.org_name} is live at ${orgPath(res.data?.slug ?? "")}, but this request didn't get marked approved, so it still shows as waiting. Don't approve it again: the site is already made. Tell an admin.${res.data.inviteLink ? ` The invite email didn't go out either. Send ${row.contact_name} this link to set their password:` : ""}`,
          link: res.data.inviteLink,
        });
      } else if (res.data?.inviteLink) {
        setNotice({
          tone: "warn",
          text: `${row.org_name} is live, but the invite email didn't go out. Send ${row.contact_name} this link to set their password:`,
          link: res.data.inviteLink,
        });
      } else {
        setNotice({
          tone: "good",
          text: `${row.org_name} is live at ${orgPath(res.data?.slug ?? "")}. ${row.contact_name} got an email to set their password.`,
        });
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const waiting = rows.filter((r) => r.status === "new");
  const decided = rows.filter((r) => r.status !== "new");

  return (
    <div className="space-y-6">
      <Link href="/learning-network" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ff-muted)] hover:text-[#0F1E45]">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Learning Network
      </Link>
      <PageHeader
        title="Partner requests"
        description="Organizations that asked to bring the courses to their members. Approving creates their site and emails their contact an invite to be its admin."
      />
      {error && <Notice>{error}</Notice>}
      {notice && (
        <Notice tone={notice.tone}>
          {notice.text}
          {notice.link && <span className="mt-1 block break-all font-mono text-xs">{notice.link}</span>}
        </Notice>
      )}

      {waiting.length === 0 ? (
        <EmptyState
          title="No requests waiting"
          body="New requests from the public form at /network/join-the-network show up here."
        />
      ) : (
        <div className="space-y-4">
          {waiting.map((r) => (
            <Panel key={r.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold tracking-tight">{r.org_name}</h2>
                <span className="text-sm text-[var(--ff-muted)]">{formatDate(r.created_at)}</span>
              </div>
              <p className="text-[15px]">
                {r.contact_name} · <a className="underline" href={`mailto:${r.contact_email}`}>{r.contact_email}</a>
              </p>
              {r.audience && <p className="text-[15px] text-[var(--ff-muted)]">Serves: {r.audience}</p>}
              {r.expected_learners != null && (
                <p className="text-[15px] text-[var(--ff-muted)]">About {r.expected_learners} learners in the first year</p>
              )}
              {(r.lead_preference || (r.courses?.length ?? 0) > 0 || r.wants_headsets) && (
                <div className="flex flex-wrap gap-1.5">
                  {r.lead_preference && <Pill tone="accent">{LEAD_LABEL[r.lead_preference]}</Pill>}
                  {(r.courses ?? []).map((c) => (
                    <Pill key={c}>{requestCourseTitle(c)}</Pill>
                  ))}
                  {r.wants_headsets && <Pill>Proving Ground</Pill>}
                </div>
              )}
              {r.about && <p className="whitespace-pre-line text-[15px] text-[#1B2D5C]">{r.about}</p>}
              <div className="flex flex-wrap items-end gap-3 pt-1">
                <label className="text-sm">
                  <span className="mb-1 block font-medium">Web address</span>
                  <span className="flex items-center gap-1 font-mono text-sm text-[var(--ff-muted)]">
                    /network/
                    <input
                      className={`${inputClass} w-56 font-mono text-sm`}
                      value={slugs[r.id] ?? slugify(r.org_name)}
                      onChange={(e) => setSlugs((s) => ({ ...s, [r.id]: slugify(e.target.value) }))}
                      aria-label={`Web address for ${r.org_name}`}
                    />
                  </span>
                </label>
                <Button onClick={() => decide(r, "approved")} busy={busy === r.id}>
                  Approve and create site
                </Button>
                <Button variant="outline" onClick={() => decide(r, "declined")} disabled={busy === r.id}>
                  Decline
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      )}

      {decided.length > 0 && (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                <th className="px-5 py-3 font-medium">Organization</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Asked</th>
                <th className="px-5 py-3 font-medium">Decision</th>
              </tr>
            </thead>
            <tbody>
              {decided.map((r) => (
                <tr key={r.id} className="border-b border-[#E9EDF6] last:border-0">
                  <td className="px-5 py-3 font-semibold">{r.org_name}</td>
                  <td className="px-4 py-3">{r.contact_email}</td>
                  <td className="px-4 py-3">{formatDate(r.created_at)}</td>
                  <td className="px-5 py-3">
                    <Pill tone={r.status === "approved" ? "good" : "neutral"}>
                      {r.status === "approved" ? "Approved" : "Declined"}
                    </Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}
