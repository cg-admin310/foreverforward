"use client";

// The class's Headsets tab: give the org's Quest headsets (running the Forever
// Forward data-center simulator) to learners who've signed the headset
// agreement, start jobs for them, pause / resume / stop / watch, confirm the
// results, and hand the headsets back. Shown only when the org has XR practice
// switched on. Pairing a new headset happens on the org's Headsets page. The
// tab asks the site for the class's headsets every 2 s while it's open.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Headset, Pause, Play, Square } from "lucide-react";
import {
  assignHeadset,
  confirmTurn,
  discardTurn,
  endXrSession,
  handBackHeadset,
  setTurnControl,
  setTurnWatch,
  startTurn,
} from "@/lib/actions/network/xr";
import { attempt } from "@/lib/network/report-error";
import { orgPath } from "@/lib/network/constants";
import {
  XR_ERROR_LABELS,
  XR_LIMITS,
  XR_SCENARIOS,
  scenarioLabel,
  shortName,
  type XrDeviceView,
  type XrResultBody,
  type XrTurnView,
} from "@/lib/network/xr";
import type { ClassDashboard } from "@/lib/network/cohorts";
import type { ActionResult } from "@/lib/network/types";
import { Button, EmptyState, Notice, Panel, Pill, inputClass, useConfirm, type ConfirmOptions } from "@/components/network/ui";
import { useXrState } from "@/components/network/cohorts/use-xr-state";
import { cn } from "@/lib/utils";

const POLL_MS = 2000;
const PICTURE_MS = 1000;

export const mmss = (s: number) => {
  const v = Math.max(0, Math.round(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};
export const ago = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`);

interface Learner {
  enrollmentId: string;
  label: string;
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

export function HeadsetsTab({
  orgId,
  data,
  giveTo = null,
}: {
  orgId: string;
  data: ClassDashboard;
  /** A learner to pick in Give out a headset (from the Learners tab). */
  giveTo?: string | null;
}) {
  const classId = data.cohort.id;
  const learners: Learner[] = data.learners
    .map((l) => ({ enrollmentId: l.enrollmentId, label: shortName(l.name) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const learnerLabel = (id: string | null) => (id ? learners.find((l) => l.enrollmentId === id)?.label : undefined);

  const { state, offline, reload: load } = useXrState(orgId, classId, { pollMs: POLL_MS });
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  /** Runs an instructor action, shows its message, and refreshes right away. */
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

  const devices = state ? [...state.devices].sort((a, b) => a.name.localeCompare(b.name)) : [];
  const turns = state?.turns ?? [];
  const signed = new Set(state?.signed ?? []);
  const turnById = new Map(turns.map((t) => [t.id, t]));
  const watching = turns.find((t) => t.status === "in_progress" && t.watch) ?? null;
  const toConfirm = turns.filter((t) => t.status === "awaiting_confirmation");
  const earlier = turns.filter((t) => t.status !== "in_progress" && t.status !== "awaiting_confirmation");
  const playing = turns.filter((t) => t.status === "in_progress").length;
  const holding = new Set(devices.map((d) => d.assignedEnrollmentId));

  const endSession = async () => {
    const ok = await confirm({
      title: "Collect all headsets?",
      body: "Running jobs stop and every headset in this class is handed back.",
      confirmLabel: "Collect all headsets",
      tone: "danger",
    });
    if (!ok) return;
    await act("end", () => endXrSession(orgId, classId), "Class session ended. The headsets are back with the organization.");
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ff-muted)]">
          {state ? (
            <>
              {devices.length} headset{devices.length === 1 ? "" : "s"} out · {playing} playing · {toConfirm.length} to confirm ·{" "}
              {signed.size} of {learners.length} signed the agreement
            </>
          ) : (
            "Loading headsets…"
          )}
        </p>
        <Button variant="danger" size="sm" busy={busy === "end"} disabled={devices.length === 0} onClick={endSession}>
          Collect all headsets
        </Button>
      </div>

      {offline && <Notice tone="warn">Can&apos;t reach the site right now. Retrying every few seconds.</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-6">
          <section>
            <h2 className="text-lg font-semibold text-[var(--ff-ink)]">Headsets in this class</h2>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">
              Pick a job and Start. Pause, Resume and Stop reach the headset within a few seconds. Hand a headset back when
              they&apos;re done.
            </p>
            <div className="mt-3 space-y-3">
              {state && devices.length === 0 ? (
                <EmptyState
                  icon={Headset}
                  title="No headsets given out yet"
                  body="Give one to a learner under Give out a headset. Learners sign the headset agreement on their course page first."
                />
              ) : (
                devices.map((d) => (
                  <DeviceCard
                    key={d.id}
                    device={d}
                    holder={learnerLabel(d.assignedEnrollmentId) ?? "A learner"}
                    turn={d.currentTurnId ? turnById.get(d.currentTurnId) ?? null : null}
                    busy={busy}
                    confirm={confirm}
                    onStart={(module) => act(`start-${d.id}`, () => startTurn(orgId, classId, { deviceId: d.id, module, stage: 2 }))}
                    onControl={(turnId, control) => act(`ctl-${turnId}`, () => setTurnControl(orgId, classId, turnId, control))}
                    onWatch={(turnId, watch) => act(`watch-${turnId}`, () => setTurnWatch(orgId, classId, turnId, watch))}
                    onHandBack={() => act(`back-${d.id}`, () => handBackHeadset(orgId, classId, d.id), `${d.name} is back with the organization.`)}
                  />
                ))
              )}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--ff-ink)]">Results to confirm</h2>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">
              Check the name is right (change it if someone else played), then Confirm. Discard a result that shouldn&apos;t count.
              Confirmed results show on the learner&apos;s course page.
            </p>
            <div className="mt-3 space-y-2">
              {toConfirm.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--ff-line-strong)] px-4 py-5 text-center text-sm text-[var(--ff-muted)]">
                  Nothing to confirm. Results show up here when a job ends.
                </p>
              ) : (
                toConfirm.map((t) => (
                  <ResultRow
                    key={t.id}
                    turn={t}
                    learners={learners}
                    busy={busy}
                    onConfirm={(enrollmentId) => act(`confirm-${t.id}`, () => confirmTurn(orgId, classId, t.id, enrollmentId))}
                    onDiscard={async () => {
                      const ok = await confirm({
                        title: "Discard this result?",
                        body: "It won't count for anyone.",
                        confirmLabel: "Discard",
                        tone: "danger",
                      });
                      if (ok) act(`discard-${t.id}`, () => discardTurn(orgId, classId, t.id));
                    }}
                  />
                ))
              )}
            </div>
            {earlier.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold text-[var(--ff-ink)]">Earlier jobs ({earlier.length})</summary>
                <ul className="mt-2 divide-y divide-[var(--ff-line-soft)] rounded-lg border border-[var(--ff-line)]">
                  {earlier.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2.5 text-sm">
                      <div>
                        <span className="font-medium text-[var(--ff-ink)]">{learnerLabel(t.enrollmentId) ?? t.firstName}</span>
                        <span className="text-[var(--ff-muted)]"> · {scenarioLabel(t.module)}</span>
                        {t.result ? (
                          <ResultSummary result={t.result} />
                        ) : (
                          <p className="text-xs text-[var(--ff-subtle)]">{t.endReason ?? "No result."}</p>
                        )}
                      </div>
                      <OutcomePill status={t.status} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <LiveView
            orgId={orgId}
            classId={classId}
            turn={watching}
            device={watching ? devices.find((d) => d.id === watching.deviceId) ?? null : null}
            busy={busy}
            onWatch={(turnId, watch) => act(`watch-${turnId}`, () => setTurnWatch(orgId, classId, turnId, watch))}
          />
          <AssignPanel
            orgSlug={data.orgSlug}
            free={state?.free ?? []}
            learners={learners}
            signed={signed}
            holding={holding}
            busy={busy === "assign"}
            preselect={giveTo}
            onAssign={async (deviceId, enrollmentId) => {
              const res = await act("assign", () => assignHeadset(orgId, classId, deviceId, enrollmentId));
              return res.success;
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * One headset, out with a learner
 * ------------------------------------------------------------------------ */

function DeviceCard({
  device: d,
  holder,
  turn: t,
  busy,
  confirm,
  onStart,
  onControl,
  onWatch,
  onHandBack,
}: {
  device: XrDeviceView;
  holder: string;
  turn: XrTurnView | null;
  busy: string | null;
  confirm: Confirm;
  onStart: (module: string) => void;
  onControl: (turnId: string, control: "run" | "pause" | "stop") => void;
  onWatch: (turnId: string, watch: boolean) => void;
  onHandBack: () => void;
}) {
  const [job, setJob] = useState(XR_SCENARIOS[0].module);

  const status = d.online ? (
    <Pill tone="good">Online</Pill>
  ) : d.left ? (
    <Pill>App closed</Pill>
  ) : t ? (
    <Pill tone="bad">Not responding {ago(d.unseenSeconds)}</Pill>
  ) : (
    <Pill>Offline {ago(d.unseenSeconds)}</Pill>
  );

  const handBack = async () => {
    const ok = await confirm({
      title: `Take ${d.name} back from ${holder}?`,
      body: t ? "Their running job ends without a result." : undefined,
      confirmLabel: "Hand back",
    });
    if (ok) onHandBack();
  };
  const stop = async () => {
    if (!t) return;
    const ok = await confirm({
      title: `Stop ${t.firstName}'s job?`,
      body: "It's saved as not finished.",
      confirmLabel: "Stop the job",
      tone: "danger",
    });
    if (ok) onControl(t.id, "stop");
  };

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--ff-ink)]">{d.name}</span>
          <span className="text-sm text-[var(--ff-muted)]">with {holder}</span>
          {status}
        </div>
        <Button variant="ghost" size="sm" onClick={handBack} busy={busy === `back-${d.id}`}>
          Hand back
        </Button>
      </div>

      {t ? (
        <div className="mt-3">
          <div className="flex items-start justify-between gap-3 rounded-lg bg-[#F4F6FB] px-3.5 py-2.5">
            <div>
              <p className="font-medium text-[var(--ff-ink)]">
                {t.firstName} · {scenarioLabel(t.module)}
              </p>
              <p className="mt-1 flex flex-wrap gap-1.5">
                {t.control === "stop" ? (
                  <Pill>Stopping…</Pill>
                ) : t.control === "pause" ? (
                  <Pill tone="warn">Paused</Pill>
                ) : (
                  <Pill tone="good">Playing</Pill>
                )}
                {t.watch && <Pill tone="accent">Watching</Pill>}
              </p>
            </div>
            <span className="font-mono text-lg tabular-nums text-[var(--ff-ink)]" title="Time played (pauses not counted)">
              {mmss(t.playedSeconds)}
            </span>
          </div>
          {!d.online && !d.left && (
            <p className="mt-2 text-sm text-[#6B4F0A]">
              The headset isn&apos;t answering. If it stays silent for {Math.round(XR_LIMITS.lost / 60)} minutes the job ends by itself.
            </p>
          )}
          {d.left && <p className="mt-2 text-sm text-[var(--ff-muted)]">Headset practice was closed on the headset. Waiting a few seconds for its result.</p>}
          {t.control !== "stop" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {t.control === "pause" ? (
                <Button variant="primary" size="sm" busy={busy === `ctl-${t.id}`} onClick={() => onControl(t.id, "run")}>
                  <Play className="h-4 w-4" aria-hidden /> Resume
                </Button>
              ) : (
                <Button variant="outline" size="sm" busy={busy === `ctl-${t.id}`} onClick={() => onControl(t.id, "pause")}>
                  <Pause className="h-4 w-4" aria-hidden /> Pause
                </Button>
              )}
              {t.watch ? (
                <Button variant="outline" size="sm" busy={busy === `watch-${t.id}`} onClick={() => onWatch(t.id, false)}>
                  <EyeOff className="h-4 w-4" aria-hidden /> Stop watching
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled={!d.online} busy={busy === `watch-${t.id}`} onClick={() => onWatch(t.id, true)}>
                  <Eye className="h-4 w-4" aria-hidden /> Watch
                </Button>
              )}
              <Button variant="danger" size="sm" onClick={stop}>
                <Square className="h-4 w-4" aria-hidden /> Stop
              </Button>
            </div>
          )}
        </div>
      ) : d.online ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select aria-label="Job" className={cn(inputClass, "w-auto py-1.5")} value={job} onChange={(e) => setJob(e.target.value)}>
            {XR_SCENARIOS.map((s) => (
              <option key={s.module} value={s.module}>
                {s.label}
              </option>
            ))}
          </select>
          <Button variant="primary" size="sm" busy={busy === `start-${d.id}`} onClick={() => onStart(job)}>
            Start
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-[var(--ff-muted)]">
          {d.left
            ? "Headset practice was closed on this headset. Open it again to start a job."
            : `Not seen for ${ago(d.unseenSeconds)}. Check it's on, the simulator is open and it has Wi-Fi.`}
        </p>
      )}
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Giving out a headset
 * ------------------------------------------------------------------------ */

function AssignPanel({
  orgSlug,
  free,
  learners,
  signed,
  holding,
  busy,
  preselect,
  onAssign,
}: {
  orgSlug: string;
  free: { id: string; name: string; online: boolean }[];
  learners: Learner[];
  signed: Set<string>;
  holding: Set<string | null>;
  busy: boolean;
  /** Pick this learner (Give headset on the Learners tab). */
  preselect: string | null;
  onAssign: (deviceId: string, enrollmentId: string) => Promise<boolean>;
}) {
  const [deviceId, setDeviceId] = useState("");
  const [who, setWho] = useState(preselect ?? "");
  const headsetRef = useRef<HTMLSelectElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const ready = learners.filter((l) => signed.has(l.enrollmentId) && !holding.has(l.enrollmentId));
  const pickDevice = free.some((d) => d.id === deviceId) ? deviceId : free[0]?.id ?? "";
  const pickWho = ready.some((l) => l.enrollmentId === who) ? who : ready[0]?.enrollmentId ?? "";
  const notSigned = learners.filter((l) => !signed.has(l.enrollmentId));
  const preselectReady = !!preselect && ready.some((l) => l.enrollmentId === preselect);

  // Coming from Give headset: once that learner shows as ready, bring the form
  // into view and put focus on the headset choice.
  useEffect(() => {
    if (!preselectReady || focused.current) return;
    focused.current = true;
    panelRef.current?.scrollIntoView({ block: "nearest" });
    headsetRef.current?.focus();
  }, [preselectReady]);

  return (
    <Panel className="p-4" ref={panelRef}>
      <h2 className="text-lg font-semibold text-[var(--ff-ink)]">Give out a headset</h2>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">
        One of the organization&apos;s headsets, to a learner who has signed the headset agreement.
      </p>
      {free.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--ff-muted)]">
          Every headset is out. Pair a new one on the{" "}
          <Link href={orgPath(orgSlug, "manage/headsets")} className="font-semibold underline">
            Headsets page
          </Link>
          .
        </p>
      ) : ready.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--ff-muted)]">Nobody is ready for a headset yet: learners sign the agreement first.</p>
      ) : (
        <form
          className="mt-3 space-y-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onAssign(pickDevice, pickWho)) setWho("");
          }}
        >
          <select ref={headsetRef} aria-label="Headset" className={inputClass} value={pickDevice} onChange={(e) => setDeviceId(e.target.value)}>
            {free.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
                {d.online ? "" : " (offline)"}
              </option>
            ))}
          </select>
          <select aria-label="Learner" className={inputClass} value={pickWho} onChange={(e) => setWho(e.target.value)}>
            {ready.map((l) => (
              <option key={l.enrollmentId} value={l.enrollmentId}>
                {l.label}
              </option>
            ))}
          </select>
          <Button type="submit" variant="primary" size="sm" busy={busy} disabled={!pickDevice || !pickWho}>
            Give out
          </Button>
        </form>
      )}
      {notSigned.length > 0 && (
        <p className="mt-3 text-xs text-[var(--ff-subtle)]">
          Not signed yet: {notSigned.map((l) => l.label).join(", ")}. They sign it in their course: Headset practice, at the top.
        </p>
      )}
      <p className="mt-3 text-xs text-[var(--ff-subtle)]">
        <Link href={orgPath(orgSlug, "manage/headsets")} className="underline">
          Pair or rename headsets
        </Link>
      </p>
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Results
 * ------------------------------------------------------------------------ */

export function ResultSummary({ result: r }: { result: XrResultBody }) {
  return (
    <div className="mt-1 text-xs text-[var(--ff-muted)]">
      <span className={r.done ? "font-semibold text-[#27562A]" : "font-semibold text-[#96291A]"}>
        {r.done ? "Finished" : "Not finished"}
      </span>{" "}
      · {mmss(r.seconds)} · {r.hintsUsed} hint{r.hintsUsed === 1 ? "" : "s"}
      {r.errors.length > 0 && <p className="mt-0.5">{r.errors.map((e) => XR_ERROR_LABELS[e] ?? e).join(", ")}</p>}
    </div>
  );
}

function OutcomePill({ status }: { status: XrTurnView["status"] }) {
  if (status === "confirmed") return <Pill tone="good">Confirmed</Pill>;
  if (status === "interrupted") return <Pill tone="bad">Interrupted</Pill>;
  if (status === "stopped") return <Pill>Stopped</Pill>;
  return <Pill>Discarded</Pill>;
}

function ResultRow({
  turn: t,
  learners,
  busy,
  onConfirm,
  onDiscard,
}: {
  turn: XrTurnView;
  learners: Learner[];
  busy: string | null;
  onConfirm: (enrollmentId: string) => void;
  onDiscard: () => void;
}) {
  const [who, setWho] = useState(t.enrollmentId);
  const known = learners.some((l) => l.enrollmentId === t.enrollmentId);
  return (
    <Panel className="flex flex-wrap items-start justify-between gap-3 p-3.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Who played" className={cn(inputClass, "w-auto py-1")} value={who} onChange={(e) => setWho(e.target.value)}>
            {!known && <option value={t.enrollmentId}>{t.firstName}</option>}
            {learners.map((l) => (
              <option key={l.enrollmentId} value={l.enrollmentId}>
                {l.label}
              </option>
            ))}
          </select>
          <span className="text-sm text-[var(--ff-muted)]">{scenarioLabel(t.module)}</span>
        </div>
        {t.result && <ResultSummary result={t.result} />}
        {who !== t.enrollmentId && <p className="mt-1 text-xs text-[#6B4F0A]">This result will be saved for the person you picked.</p>}
      </div>
      <div className="flex gap-2">
        <Button variant="primary" size="sm" busy={busy === `confirm-${t.id}`} onClick={() => onConfirm(who)}>
          Confirm
        </Button>
        <Button variant="ghost" size="sm" busy={busy === `discard-${t.id}`} onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Live view: the virtual lab only, never the room. Nothing is recorded.
 * ------------------------------------------------------------------------ */

function LiveView({
  orgId,
  classId,
  turn,
  device,
  busy,
  onWatch,
}: {
  orgId: string;
  classId: string;
  turn: XrTurnView | null;
  device: XrDeviceView | null;
  busy: string | null;
  onWatch: (turnId: string, watch: boolean) => void;
}) {
  const [picture, setPicture] = useState<string | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const urlRef = useRef<string | null>(null);
  const deviceId = turn?.deviceId ?? null;

  useEffect(() => {
    if (!deviceId) return;
    let stopped = false;
    const fetchPicture = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(
          `/api/network/xr/view/${encodeURIComponent(deviceId)}?org=${encodeURIComponent(orgId)}&class=${encodeURIComponent(classId)}`,
          { cache: "no-store" }
        );
        if (stopped) return;
        if (!res.ok) {
          setAge(null);
          return;
        }
        const blob = await res.blob();
        if (stopped) return;
        const url = URL.createObjectURL(blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = url;
        setPicture(url);
        setAge(Number(res.headers.get("X-Frame-Age") ?? "0"));
      } catch {
        // A dropped picture is skipped; the next one replaces it.
      }
    };
    fetchPicture();
    const timer = window.setInterval(fetchPicture, PICTURE_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
      setPicture(null);
      setAge(null);
    };
  }, [deviceId, orgId, classId]);

  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-[var(--ff-ink)]">Live view</h2>
        {turn && <Pill tone="accent">Watching</Pill>}
      </div>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">
        The virtual lab only, as the learner sees it. Their room and camera are never sent, and nothing is recorded.
      </p>
      {turn ? (
        <div className="mt-3">
          <div className="aspect-video overflow-hidden rounded-lg bg-[#0F1E45]">
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={picture} alt={`Lab view from ${device?.name ?? "the headset"}`} className="h-full w-full object-contain" />
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-white/80">Waiting for the first picture…</p>
            )}
          </div>
          <p className="mt-2 text-sm text-[var(--ff-ink)]">
            <span className="font-semibold">{turn.firstName}</span> on {device?.name ?? "the headset"} · {scenarioLabel(turn.module)}
          </p>
          <p className="text-xs text-[var(--ff-subtle)]">
            {age == null ? "Waiting for a picture" : age <= 3 ? "Up to date" : `Picture is ${age} s old`} · stops by itself in{" "}
            {mmss(turn.watchSecondsLeft)}
          </p>
          <div className="mt-2 flex gap-2">
            {turn.watchSecondsLeft < 180 && (
              <Button variant="outline" size="sm" busy={busy === `watch-${turn.id}`} onClick={() => onWatch(turn.id, true)}>
                Keep watching
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => onWatch(turn.id, false)}>
              Stop watching
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-3 rounded-lg border border-dashed border-[var(--ff-line-strong)] px-4 py-6 text-center text-sm text-[var(--ff-muted)]">
          Press Watch on a running headset to see its lab view here. Watching lasts 10 minutes at a time and stops when you leave
          this page.
        </p>
      )}
    </Panel>
  );
}
