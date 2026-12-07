"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Building2, CircleAlert, ExternalLink, FileText, Plus, Inbox, Box, MessageSquare } from "lucide-react";
import { createOrg, setOrgStatus, type OrgRow } from "@/lib/actions/network/orgs";
import { setOrgXr } from "@/lib/actions/network/xr";
import { xrEnabled } from "@/lib/network/xr";
import { NETWORK_BASE, orgPath, orgThemeVars, slugify } from "@/lib/network/constants";
import { Button, EmptyState, Field, Notice, OrgMark, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

export function NetworkAdmin({ orgs, error }: { orgs: OrgRow[]; error: string | null }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "bad" | "warn"; text: string } | null>(null);
  const hasHost = orgs.some((o) => o.is_host);

  const toggle = async (org: OrgRow) => {
    setBusyId(org.id);
    const res = await setOrgStatus(org.id, org.status === "active" ? "suspended" : "active");
    setBusyId(null);
    if (!res.success) setNotice({ tone: "bad", text: res.error ?? "Could not update the organization." });
    router.refresh();
  };

  // XR practice: the Headsets tab on this org's class pages (Quest headsets running the simulator).
  const toggleXr = async (org: OrgRow) => {
    const on = !xrEnabled(org);
    if (!on && !window.confirm(`Switch XR practice off for ${org.name}? Their headsets are signed out; saved results are kept.`)) return;
    if (
      on &&
      org.serves_minors &&
      !window.confirm(
        `${org.name} takes teens. The guardian consent form doesn't mention headsets or the live view yet. Switch XR practice on anyway?`
      )
    )
      return;
    setBusyId(`xr-${org.id}`);
    const res = await setOrgXr(org.id, on);
    setBusyId(null);
    if (!res.success) setNotice({ tone: "bad", text: res.error ?? "Could not update the organization." });
    else setNotice({ tone: "good", text: `XR practice is ${on ? "on" : "off"} for ${org.name}.` });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Learning Network</h1>
          <p className="mt-1 max-w-2xl text-[var(--ff-muted)]">
            Partner organizations get their own branded member site. You create it and hand it to their admin; they run
            it from there.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/learning-network/outcomes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <BarChart3 className="h-4 w-4" aria-hidden />
            Outcomes
          </Link>
          <Link
            href={NETWORK_BASE}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <ExternalLink className="h-4 w-4" />
            Network home
          </Link>
          <Link
            href="/learning-network/versions"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <FileText className="h-4 w-4" />
            Lesson versions
          </Link>
          <Link
            href="/learning-network/errors"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <CircleAlert className="h-4 w-4" aria-hidden />
            Error log
          </Link>
          <Link
            href="/learning-network/requests"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <Inbox className="h-4 w-4" aria-hidden />
            Partner requests
          </Link>
          <Link
            href="/learning-network/scenes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <Box className="h-4 w-4" aria-hidden />
            Scene gallery
          </Link>
          <Link
            href="/learning-network/feedback"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm font-semibold text-[#0F1E45] hover:border-[#F2A93B]/60"
          >
            <MessageSquare className="h-4 w-4" aria-hidden />
            Step feedback
          </Link>
          <Button onClick={() => setAdding((v) => !v)} variant={adding ? "outline" : "accent"}>
            <Plus className="h-4 w-4" aria-hidden />
            Add an organization
          </Button>
        </div>
      </div>

      {error && <Notice>{error}</Notice>}
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {!hasHost && !error && (
        <Notice tone="warn">
          Forever Forward&apos;s own organization and courses aren&apos;t set up yet. Run{" "}
          <code className="font-mono">npx tsx scripts/seed-network.ts</code> once to create them.
        </Notice>
      )}

      {adding && (
        <NewOrgForm
          onCreated={(text, tone = "good") => {
            setAdding(false);
            setNotice({ tone, text });
            router.refresh();
          }}
        />
      )}

      {orgs.length === 0 ? (
        <EmptyState icon={Building2} title="No organizations yet" body="Add your first partner to give them a member site." />
      ) : (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                <th className="px-5 py-3 font-medium">Organization</th>
                <th className="px-4 py-3 font-medium">Members</th>
                <th className="px-4 py-3 font-medium">Courses offered</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((org) => (
                <tr key={org.id} className="border-b border-[#E9EDF6] last:border-0" style={orgThemeVars(org) as React.CSSProperties}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-[var(--org-primary)] p-1.5">
                        <OrgMark org={org} size={28} />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 font-semibold">
                          {org.name}
                          {org.is_host && <Pill tone="warn">Host</Pill>}
                        </p>
                        <p className="truncate font-mono text-xs text-[var(--ff-subtle)]">{orgPath(org.slug)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">{org.member_count}</td>
                  <td className="px-4 py-3.5 tabular-nums">{org.course_count}</td>
                  <td className="px-4 py-3.5">
                    <Pill tone={org.status === "active" ? "good" : "bad"}>{org.status === "active" ? "Live" : "Paused"}</Pill>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={orgPath(org.slug)}
                        target="_blank"
                        className="whitespace-nowrap rounded-lg border border-[#C2CADD] bg-white ff-light px-3 py-1.5 text-sm font-semibold hover:border-[#0F1E45]/50"
                      >
                        Landing page
                      </Link>
                      <Link
                        href={orgPath(org.slug, "manage")}
                        target="_blank"
                        className="whitespace-nowrap rounded-lg border border-[#C2CADD] bg-white ff-light px-3 py-1.5 text-sm font-semibold hover:border-[#0F1E45]/50"
                      >
                        Manage
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        busy={busyId === `xr-${org.id}`}
                        aria-pressed={xrEnabled(org)}
                        title="The Headsets tab on this organization's class pages"
                        onClick={() => toggleXr(org)}
                      >
                        XR practice: {xrEnabled(org) ? "On" : "Off"}
                      </Button>
                      {!org.is_host && (
                        <Button variant="ghost" size="sm" busy={busyId === org.id} onClick={() => toggle(org)}>
                          {org.status === "active" ? "Pause" : "Resume"}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <p className="text-sm text-[var(--ff-subtle)]">
        As Forever Forward staff you can open and manage every organization&apos;s site. Pausing an organization keeps
        all of its members, posts, and progress, and closes the site until you resume it. XR practice adds a Headsets
        tab to the organization&apos;s class pages, for instructors running the Quest simulator in class; switch it on once
        their instructors are trained and have headsets.
      </p>
    </div>
  );
}

function NewOrgForm({ onCreated }: { onCreated: (message: string, tone?: "good" | "warn") => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [primary, setPrimary] = useState("#0F1E45");
  const [accent, setAccent] = useState("#F2A93B");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const address = slug || slugify(name);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createOrg({
      name,
      slug: address,
      tagline,
      adminName,
      adminEmail,
      primaryColor: primary,
      accentColor: accent,
    });
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not create the organization.");
      return;
    }
    const who = adminName || adminEmail;
    if (res.data.inviteLink) {
      onCreated(
        `${name} is live, but we couldn't email ${who}'s invite just now. Send them this link to set their password (it works once, so send it soon): ${res.data.inviteLink}`,
        "warn"
      );
      return;
    }
    onCreated(
      res.data.adminCreated
        ? `${name} is live. We emailed ${adminEmail} an invite to set their password; then they sign in at ${orgPath(res.data.slug, "sign-in")}.`
        : `${name} is live. ${adminEmail} already had an account, so they can sign in at ${orgPath(res.data.slug, "sign-in")} with their existing password.`
    );
  };

  return (
    <Panel className="p-5 sm:p-6">
      <form onSubmit={submit} className="space-y-6">
        {error && <Notice>{error}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Organization name">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          </Field>
          <Field label="Web address" hint={`Their site will live at ${NETWORK_BASE}/${address || "their-name"}`}>
            <input
              className={cn(inputClass, "font-mono text-sm")}
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder={slugify(name) || "their-name"}
            />
          </Field>
          <Field label="Tagline (optional)" className="sm:col-span-2">
            <input className={inputClass} value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={140} />
          </Field>
          <Field label="Main color" hint="They can change both colors and add a logo later.">
            <div className="flex items-center gap-2">
              <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-[#C2CADD] bg-white ff-light p-1" aria-label="Main color" />
              <span className="font-mono text-sm uppercase text-[var(--ff-muted)]">{primary}</span>
            </div>
          </Field>
          <Field label="Button color">
            <div className="flex items-center gap-2">
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-[#C2CADD] bg-white ff-light p-1" aria-label="Button color" />
              <span className="font-mono text-sm uppercase text-[var(--ff-muted)]">{accent}</span>
            </div>
          </Field>
        </div>

        <div>
          <h2 className="font-semibold">Their admin</h2>
          <p className="mt-0.5 text-sm text-[var(--ff-muted)]">
            The person at the organization who will run the site. They can add more admins and instructors themselves.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input className={inputClass} value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
            </Field>
            <Field label="Email" hint="New people get an email invite to set their own password.">
              <input className={inputClass} type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required />
            </Field>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" busy={busy} size="lg">
            Create organization
          </Button>
        </div>
      </form>
    </Panel>
  );
}
