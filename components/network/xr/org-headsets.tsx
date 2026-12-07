"use client";

// The org's Headsets page: pair Quest headsets to the organization (once),
// rename or remove them, and see who has each one right now.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Headset } from "lucide-react";
import { forgetHeadset, pairHeadset, renameHeadset } from "@/lib/actions/network/xr";
import { attempt } from "@/lib/network/report-error";
import { orgPath } from "@/lib/network/constants";
import type { XrOrgDevice } from "@/lib/network/xr";
import type { ActionResult } from "@/lib/network/types";
import { Button, EmptyState, Notice, Panel, Pill, inputClass, useConfirm, usePrompt } from "@/components/network/ui";
import { ago } from "@/components/network/cohorts/headsets-tab";
import { cn } from "@/lib/utils";

const POLL_MS = 4000;

export function OrgHeadsets({ orgId, orgSlug }: { orgId: string; orgSlug: string }) {
  const [devices, setDevices] = useState<XrOrgDevice[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();
  const [prompt, promptDialog] = usePrompt();

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/network/xr/devices?org=${encodeURIComponent(orgId)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setDevices(((await res.json()) as { devices: XrOrgDevice[] }).devices);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [orgId]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const act = async <T,>(key: string, run: () => Promise<ActionResult<T>>, okText?: string) => {
    setBusy(key);
    setMessage(null);
    const res = await attempt(run);
    setBusy(null);
    if (!res.success) setMessage({ tone: "bad", text: res.error ?? "That didn't go through. Check your connection and try again." });
    else if (okText) setMessage({ tone: "good", text: okText });
    await load();
    return res;
  };

  const list = devices ? [...devices].sort((a, b) => a.name.localeCompare(b.name)) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      {confirmDialog}
      {promptDialog}
      <div className="space-y-3">
        {offline && <Notice tone="warn">Can&apos;t reach the site right now. Retrying every few seconds.</Notice>}
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {devices && list.length === 0 ? (
          <EmptyState
            icon={Headset}
            title="No headsets paired yet"
            body="Open the simulator on a headset and type the code it shows under Pair a headset."
          />
        ) : (
          list.map((d) => (
            <Panel key={d.id} className={cn("flex flex-wrap items-center justify-between gap-3 p-4", !d.online && "opacity-80")}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ff-ink)]">{d.name}</span>
                  {d.online ? (
                    <Pill tone="good">Online</Pill>
                  ) : d.left ? (
                    <Pill>App closed</Pill>
                  ) : (
                    <Pill>Offline {ago(d.unseenSeconds)}</Pill>
                  )}
                  {d.running && <Pill tone="accent">Running a job</Pill>}
                </div>
                <p className="mt-1 text-sm text-[var(--ff-muted)]">
                  {d.assignedTo ? (
                    <>
                      With {d.assignedTo.firstName} in{" "}
                      <Link
                        href={orgPath(
                          orgSlug,
                          d.assignedTo.courseId
                            ? `manage/courses/${d.assignedTo.courseId}/classes/${d.assignedTo.classId}?tab=headsets`
                            : "manage/courses"
                        )}
                        className="font-medium underline"
                      >
                        {d.assignedTo.className}
                      </Link>
                    </>
                  ) : (
                    "Available"
                  )}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  busy={busy === `rename-${d.id}`}
                  onClick={async () => {
                    const name = await prompt({
                      title: `Rename ${d.name}`,
                      label: "Name for this headset",
                      hint: "For example, the number on its case.",
                      initialValue: d.name,
                      maxLength: 30,
                    });
                    if (name) act(`rename-${d.id}`, () => renameHeadset(orgId, d.id, name));
                  }}
                >
                  Rename
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  busy={busy === `forget-${d.id}`}
                  onClick={async () => {
                    const extra = d.running ? "Its running job ends without a result. " : "";
                    const ok = await confirm({
                      title: `Remove ${d.name}?`,
                      body: `${extra}It will need pairing again.`,
                      confirmLabel: "Remove",
                      tone: "danger",
                    });
                    if (ok) act(`forget-${d.id}`, () => forgetHeadset(orgId, d.id), `${d.name} was removed.`);
                  }}
                >
                  Remove
                </Button>
              </div>
            </Panel>
          ))
        )}
      </div>
      <PairPanel
        devices={list}
        busy={busy === "pair"}
        onPair={async (code, replaces) => {
          const res = await act("pair", () => pairHeadset(orgId, code, replaces));
          if (res.success && res.data) {
            setMessage({ tone: "good", text: `${res.data.name} is paired. Give it to a learner from their class's Headsets tab.` });
          }
          return res.success;
        }}
      />
    </div>
  );
}

function PairPanel({
  devices,
  busy,
  onPair,
}: {
  devices: XrOrgDevice[];
  busy: boolean;
  onPair: (code: string, replaces: string | null) => Promise<boolean>;
}) {
  const [code, setCode] = useState("");
  const [replaces, setReplaces] = useState("");
  const replaceable = devices.filter((d) => !d.online && !d.running);
  const chosen = replaceable.some((d) => d.id === replaces) ? replaces : "";

  return (
    <Panel className="h-fit p-4">
      <h2 className="text-lg font-semibold text-[var(--ff-ink)]">Pair a headset</h2>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">
        Open the simulator on the headset: it shows a 6-letter code. Type it here. A headset stays paired to the organization, so
        this is once per headset. If one shows a code again (after a reset), pair it as the headset it replaces to keep its name.
      </p>
      <form
        className="mt-3 space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await onPair(code, chosen || null)) {
            setCode("");
            setReplaces("");
          }
        }}
      >
        <input
          aria-label="Code from the headset"
          className={cn(inputClass, "font-mono text-lg uppercase tracking-[0.3em]")}
          maxLength={7}
          placeholder="CODE"
          autoComplete="off"
          spellCheck={false}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        {replaceable.length > 0 && (
          <select aria-label="Pair as" className={inputClass} value={chosen} onChange={(e) => setReplaces(e.target.value)}>
            <option value="">As a new headset</option>
            {replaceable.map((d) => (
              <option key={d.id} value={d.id}>
                As {d.name} (replaces it)
              </option>
            ))}
          </select>
        )}
        <Button type="submit" variant="primary" size="sm" busy={busy} disabled={code.replace(/[\s-]/g, "").length !== 6}>
          Pair
        </Button>
      </form>
    </Panel>
  );
}
