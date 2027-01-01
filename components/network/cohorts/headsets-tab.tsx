"use client";

// The class's Headsets tab: give the org's Quest headsets (running the Forever
// Forward data-center simulator) to learners who've signed the headset
// agreement, start jobs for them, pause / resume / stop / watch, confirm the
// results, and hand the headsets back (or straight on to the next learner).
// Shown only when the org has XR practice switched on. Pairing a new headset
// happens on the org's Headsets page; a headset of this class that restarted
// can be paired again right here. The tab asks the site for the class's
// headsets every 4 s while it's open, every 2 s while a job is running.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Headset, Pause, Play, Square } from "lucide-react";
import {
  assignHeadset,
  confirmTurn,
  discardTurn,
  endXrSession,
  handBackHeadset,
  nextLearner,
  pairAgainInClass,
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
  type XrElsewhereDevice,
  type XrFreeDevice,
  type XrLearnerSummary,
  type XrResultBody,
  type XrTurnView,
} from "@/lib/network/xr";
import type { ClassDashboard } from "@/lib/network/cohorts";
import type { ActionResult } from "@/lib/network/types";
import { Button, EmptyState, Notice, Panel, Pill, inputClass, useConfirm, type ConfirmOptions } from "@/components/network/ui";
import { useXrState } from "@/components/network/cohorts/use-xr-state";
import { cn } from "@/lib/utils";

const POLL_IDLE_MS = 4000;
const POLL_RUNNING_MS = 2000;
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

const NAVY = "var(--org-primary,#0F1E45)";
const GOLD = "var(--org-accent,#F2A93B)";
const AVATAR_TINTS = ["#FDF3E1", "#E3ECFF", "#E3F4E8", "#F3E6FA", "#FFE7E3"];
const AVATAR_RINGS = ["#F2A93B", "#5B7FD6", "#2FA35A", "#9B5CC4", "#E0705F"];

/** A round initial, tinted the same way for the same learner everywhere on the tab. */
function Avatar({ id, name, size = "md" }: { id: string; name: string; size?: "sm" | "md" }) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const i = h % AVATAR_TINTS.length;
  return (
    <span
      aria-hidden
      className={cn(
        "grid flex-none place-items-center rounded-full border-2 font-display font-extrabold text-[#0F1E45]",
        size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-base"
      )}
      style={{ background: AVATAR_TINTS[i], borderColor: AVATAR_RINGS[i] }}
    >
      {(name.trim().charAt(0) || "?").toUpperCase()}
    </span>
  );
}

function Count({ n, hot = false }: { n: number | string; hot?: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-bold",
        hot ? "bg-[var(--org-accent,#F2A93B)] text-[var(--org-on-accent,#0F1E45)]" : "bg-[var(--ff-surface-muted,#EBEFF8)] text-[var(--ff-muted)]"
      )}
    >
      {n}
    </span>
  );
}

function SectionHead({ title, count, hot, children }: { title: string; count?: number | string; hot?: boolean; children?: React.ReactNode }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold text-[var(--ff-ink)]">{title}</h2>
        {count !== undefined && count !== "" && <Count n={count} hot={hot} />}
      </div>
      {children && <p className="mt-1 text-sm text-[var(--ff-muted)]">{children}</p>}
    </div>
  );
}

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

  const [pollMs, setPollMs] = useState(POLL_IDLE_MS);
  const { state, offline, reload: load } = useXrState(orgId, classId, { pollMs });
  const [picked, setPicked] = useState<string | null>(null);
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

  const devices = state ? [...state.devices].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name)) : [];
  const turns = state?.turns ?? [];
  const signed = new Set(state?.signed ?? []);
  const needsGuardian = new Set(state?.needsGuardian ?? []);
  const turnById = new Map(turns.map((t) => [t.id, t]));
  const running = turns.filter((t) => t.status === "in_progress");
  // The Live view shows what this instructor watches; another instructor's watching shows on the tile.
  const watching =
    running.find((t) => t.watch && t.watchedByMe) ?? running.find((t) => t.watch && t.id === picked) ?? null;
  const toConfirm = turns.filter((t) => t.status === "awaiting_confirmation");
  const earlier = turns.filter((t) => t.status !== "in_progress" && t.status !== "awaiting_confirmation");
  const holding = new Set(devices.map((d) => d.assignedEnrollmentId));
  const online = devices.filter((d) => d.online).length;
  // Ready for a headset: signed, and (under 18) a guardian's OK, and not holding one.
  const ready = learners.filter((l) => signed.has(l.enrollmentId) && !needsGuardian.has(l.enrollmentId) && !holding.has(l.enrollmentId));

  // Counted in full by the site, not from the job list above.
  const progress = new Map<string, XrLearnerSummary>((state?.summary ?? []).map((p) => [p.enrollmentId, p]));
  const confirmed = (state?.summary ?? []).reduce((n, p) => n + p.jobs, 0);

  // Ask every 2 s while something runs, every 4 s otherwise.
  const wantMs = running.length > 0 ? POLL_RUNNING_MS : POLL_IDLE_MS;
  if (wantMs !== pollMs) setPollMs(wantMs);

  const watch = (turnId: string, on: boolean) => {
    if (on) setPicked(turnId);
    else if (picked === turnId) setPicked(null);
    return act(`watch-${turnId}`, () => setTurnWatch(orgId, classId, turnId, on));
  };

  // Running jobs that can be watched from the Live view, without hunting for the tile.
  const watchable = running.filter((t) => t.control !== "stop" && devices.some((d) => d.id === t.deviceId && d.online));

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

  const stats: { n: number | string; label: string; hot?: boolean }[] = [
    { n: state ? `${online}/${devices.length}` : "–", label: "Headsets online" },
    { n: state ? running.length : "–", label: "Playing now" },
    { n: state ? toConfirm.length : "–", label: "To confirm", hot: toConfirm.length > 0 },
    { n: state ? confirmed : "–", label: "Confirmed" },
    { n: state ? `${signed.size}/${learners.length}` : "–", label: "Signed the agreement" },
  ];

  // Today's session if there is one, otherwise the next one, in the class's time zone.
  const session = (() => {
    const tz = data.cohort.timezone || undefined;
    const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: tz });
    const now = new Date();
    const upcoming = [...data.sessions]
      .filter((r) => new Date(r.endsAt ?? r.startsAt).getTime() >= now.getTime() - 3 * 3600 * 1000)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const row = upcoming[0];
    if (!row) return null;
    const start = new Date(row.startsAt);
    const today = day(start) === day(now);
    const time = start.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
    const when = today ? time : `${start.toLocaleDateString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" })}, ${time}`;
    return { row, today, when };
  })();

  // The three steps of a turn, with the one that needs the instructor now picked out.
  const steps = [
    {
      title: "Give out headsets",
      body: signed.size === 0 ? "Learners sign the headset agreement first, in their course." : "To learners who signed the agreement.",
    },
    { title: "Start a job", body: "Pick the job on the headset's card. Watch, pause or stop it here." },
    { title: "Confirm results", body: "Check who played, then Confirm. A finished job counts the matching labs in their course as finished." },
  ];
  const stepNow = toConfirm.length > 0 ? 2 : devices.length > 0 ? 1 : 0;

  return (
    <div className="space-y-6">
      {confirmDialog}

      {/* Proving Ground: which class this is, today's session, and what to do next */}
      <div
        className="relative overflow-hidden rounded-2xl px-5 py-5 text-white sm:px-6"
        style={{ background: `radial-gradient(900px 260px at 90% -60%, rgba(242,169,59,.22), transparent 60%), ${NAVY}` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: GOLD }}>
              Proving Ground · Instructor view
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-[28px]">{data.cohort.name}</h2>
            <p className="mt-1 text-sm text-white/75">
              {data.course.title}
              {data.instructorName ? ` · Led by ${data.instructorName}` : ""} · {learners.length} learner{learners.length === 1 ? "" : "s"}
            </p>
            {session && (
              <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-white/[0.07] px-3 py-1.5 text-sm text-white/90">
                <span className="font-semibold" style={{ color: "#FFC85C" }}>
                  {session.today ? "Today" : "Next session"}
                </span>
                <span>{session.row.title}</span>
                <span className="text-white/60">{session.when}</span>
                {session.row.location && <span className="text-white/60">· {session.row.location}</span>}
              </p>
            )}
          </div>
          <Button
            variant="danger"
            size="sm"
            busy={busy === "end"}
            disabled={devices.length === 0}
            onClick={endSession}
            className="border-[#FF8A7A]/70 bg-transparent text-[#FFB3A8] hover:bg-white/10"
          >
            Collect all headsets
          </Button>
        </div>

        <ol className="mt-5 grid gap-2 sm:grid-cols-3" aria-label="How a turn works">
          {steps.map((st, i) => (
            <li
              key={st.title}
              aria-current={i === stepNow ? "step" : undefined}
              className={cn(
                "flex gap-3 rounded-xl border px-3.5 py-2.5",
                i === stepNow ? "border-[var(--org-accent,#F2A93B)] bg-[rgba(242,169,59,.14)]" : "border-white/15 bg-white/[0.04]"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full text-xs font-bold",
                  i === stepNow ? "bg-[var(--org-accent,#F2A93B)] text-[#0F1E45]" : "bg-white/15 text-white"
                )}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{st.title}</span>
                <span className="block text-xs text-white/65">{st.body}</span>
              </span>
            </li>
          ))}
        </ol>

        <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => (
            <div
              key={s.label}
              className={cn(
                "rounded-xl border px-3.5 py-2.5",
                s.hot ? "border-[var(--org-accent,#F2A93B)] bg-[rgba(242,169,59,.14)]" : "border-white/15 bg-white/[0.06]"
              )}
            >
              <dd className={cn("font-display text-2xl font-extrabold leading-tight tabular-nums", s.hot && "text-[#FFC85C]")}>{s.n}</dd>
              <dt className="text-xs font-semibold text-white/70">{s.label}</dt>
            </div>
          ))}
        </dl>
        {!state && <p className="mt-3 text-sm text-white/70">Loading headsets…</p>}
      </div>

      {offline && <Notice tone="warn">Can&apos;t reach the site right now. Retrying every few seconds.</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-6">
          <Panel className="p-5">
            <SectionHead title="Headsets in this class" count={devices.length || ""}>
              Pick a job and Start. Pause, Resume and Stop reach the headset within a few seconds. Hand a headset back when
              they&apos;re done.
            </SectionHead>
            <div className="mt-4">
              {state && devices.length === 0 ? (
                <EmptyState
                  icon={Headset}
                  title="No headsets given out yet"
                  body="Give one to a learner under Give out a headset. Learners sign the headset agreement on their course page first."
                />
              ) : (
                <div className="grid gap-3.5 md:grid-cols-2">
                  {devices.map((d) => (
                    <DeviceCard
                      key={d.id}
                      device={d}
                      holder={learnerLabel(d.assignedEnrollmentId) ?? "A learner"}
                      holderId={d.assignedEnrollmentId ?? d.id}
                      turn={d.currentTurnId ? turnById.get(d.currentTurnId) ?? null : null}
                      ready={ready}
                      busy={busy}
                      confirm={confirm}
                      onStart={(module) => act(`start-${d.id}`, () => startTurn(orgId, classId, { deviceId: d.id, module, stage: 2 }))}
                      onControl={(turnId, control) => act(`ctl-${turnId}`, () => setTurnControl(orgId, classId, turnId, control))}
                      onWatch={watch}
                      onHandBack={() => act(`back-${d.id}`, () => handBackHeadset(orgId, classId, d.id), `${d.name} is back with the organization.`)}
                      onNext={(enrollmentId) =>
                        act(
                          `next-${d.id}`,
                          () => nextLearner(orgId, classId, d.id, enrollmentId),
                          `${d.name} is now with ${learnerLabel(enrollmentId) ?? "the next learner"}. Pick a job and Start.`
                        )
                      }
                      onPairAgain={async (code) => {
                        const res = await act(
                          `pair-${d.id}`,
                          () => pairAgainInClass(orgId, classId, d.id, code),
                          `${d.name} is paired again and still with ${learnerLabel(d.assignedEnrollmentId) ?? "its learner"}.`
                        );
                        return res.success;
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionHead title="Results to confirm" count={toConfirm.length} hot={toConfirm.length > 0}>
              Check the name is right (change it if someone else played), then Confirm. Discard a result that shouldn&apos;t count.
              Confirmed results show on the learner&apos;s course page.
            </SectionHead>
            <div className="mt-4 space-y-2.5">
              {toConfirm.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--ff-line-strong)] bg-[var(--ff-surface)] px-4 py-6 text-center text-sm text-[var(--ff-muted)]">
                  Nothing to confirm. Results show up here when a job ends.
                </p>
              ) : (
                toConfirm.map((t) => (
                  <ResultRow
                    key={t.id}
                    turn={t}
                    deviceName={devices.find((d) => d.id === t.deviceId)?.name ?? null}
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
              <details className="mt-5 border-t border-[var(--ff-line-soft)] pt-3">
                <summary className="cursor-pointer text-sm font-semibold text-[var(--ff-ink)]">Earlier jobs ({earlier.length})</summary>
                <ul className="mt-2 divide-y divide-[var(--ff-line-soft)] rounded-lg border border-[var(--ff-line)]">
                  {earlier.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2.5 text-sm">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <Avatar id={t.enrollmentId} name={learnerLabel(t.enrollmentId) ?? t.firstName} size="sm" />
                        <div className="min-w-0">
                          <span className="font-medium text-[var(--ff-ink)]">{learnerLabel(t.enrollmentId) ?? t.firstName}</span>
                          <span className="text-[var(--ff-muted)]"> · {scenarioLabel(t.module)}</span>
                          {t.result ? (
                            <ResultSummary result={t.result} />
                          ) : (
                            <p className="text-xs text-[var(--ff-subtle)]">{t.endReason ?? "No result."}</p>
                          )}
                        </div>
                      </div>
                      <OutcomePill status={t.status} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Panel>
        </div>

        <div className="space-y-6 xl:sticky xl:top-4">
          <LiveView
            orgId={orgId}
            classId={classId}
            turn={watching}
            device={watching ? devices.find((d) => d.id === watching.deviceId) ?? null : null}
            watchable={watchable}
            busy={busy}
            onWatch={watch}
          />
          <AssignPanel
            orgSlug={data.orgSlug}
            free={state?.free ?? []}
            elsewhere={state?.elsewhere ?? []}
            learners={learners}
            ready={ready}
            waitingForGuardian={learners.filter((l) => signed.has(l.enrollmentId) && needsGuardian.has(l.enrollmentId) && !holding.has(l.enrollmentId))}
            busy={busy === "assign"}
            preselect={giveTo}
            onAssign={async (deviceId, enrollmentId) => {
              const res = await act("assign", () => assignHeadset(orgId, classId, deviceId, enrollmentId));
              return res.success;
            }}
          />
          <RosterPanel
            learners={learners}
            signed={signed}
            needsGuardian={needsGuardian}
            devices={devices}
            running={running}
            progress={progress}
          />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * One headset, out with a learner
 * ------------------------------------------------------------------------ */

type TileState = "playing" | "paused" | "ready" | "lost" | "offline";
const TILE_BAR: Record<TileState, string> = {
  playing: "#2FA35A",
  paused: "#F2A93B",
  ready: "#24386E",
  lost: "#C2362B",
  offline: "#C2CADD",
};

function DeviceCard({
  device: d,
  holder,
  holderId,
  turn: t,
  ready,
  busy,
  confirm,
  onStart,
  onControl,
  onWatch,
  onHandBack,
  onNext,
  onPairAgain,
}: {
  device: XrDeviceView;
  holder: string;
  holderId: string;
  turn: XrTurnView | null;
  /** Learners who could have this headset next. */
  ready: Learner[];
  busy: string | null;
  confirm: Confirm;
  onStart: (module: string) => void;
  onControl: (turnId: string, control: "run" | "pause" | "stop") => void;
  onWatch: (turnId: string, watch: boolean) => void;
  onHandBack: () => void;
  onNext: (enrollmentId: string) => void;
  onPairAgain: (code: string) => Promise<boolean>;
}) {
  const [job, setJob] = useState(XR_SCENARIOS[0].module);
  const [next, setNext] = useState("");
  const [code, setCode] = useState("");
  const [pairing, setPairing] = useState(false);
  const pickNext = ready.some((l) => l.enrollmentId === next) ? next : ready[0]?.enrollmentId ?? "";
  const lost = !!t && !d.online && !d.left;
  const kind: TileState = t ? (lost ? "lost" : t.control === "pause" ? "paused" : "playing") : d.online ? "ready" : "offline";

  const status = d.online ? (
    t ? (
      t.control === "stop" ? (
        <Pill>Stopping…</Pill>
      ) : t.control === "pause" ? (
        <Pill tone="warn">Paused</Pill>
      ) : (
        <Pill tone="good">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2FA35A]" aria-hidden /> Playing
        </Pill>
      )
    ) : (
      <Pill tone="good">
        <span className="h-1.5 w-1.5 rounded-full bg-[#2FA35A]" aria-hidden /> Ready
      </Pill>
    )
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
    <Panel className={cn("relative flex flex-col overflow-hidden", kind === "offline" && "bg-[#FAFBFE]")}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: TILE_BAR[kind] }} />
      <div className="flex items-center gap-2 px-4 pt-4">
        <span className="truncate font-display text-base font-extrabold text-[var(--ff-ink)]" title={d.name}>
          {d.name}
        </span>
        {status}
        <Button variant="ghost" size="sm" className="ml-auto px-2 py-1 text-xs" onClick={handBack} busy={busy === `back-${d.id}`}>
          Hand back
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-4 pb-4 pt-3">
        <div className="flex items-center gap-3">
          <Avatar id={holderId} name={t?.firstName ?? holder} />
          <div className="min-w-0">
            <p className="truncate font-semibold leading-tight text-[var(--ff-ink)]">{t?.firstName ?? holder}</p>
            <p className="truncate text-sm leading-snug text-[var(--ff-muted)]">{t ? scenarioLabel(t.module) : "Has this headset"}</p>
          </div>
          {t && (
            <div className="ml-auto text-right" title="Time played (pauses not counted)">
              <p className={cn("font-mono text-2xl font-bold leading-none tabular-nums", t.control === "pause" ? "text-[#9A5B00]" : "text-[var(--ff-ink)]")}>
                {mmss(t.playedSeconds)}
              </p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ff-subtle)]">
                {t.control === "pause" ? "paused" : "played"}
              </p>
            </div>
          )}
        </div>

        {t ? (
          <>
            {t.watch && (
              <p>
                <Pill tone="warn">
                  <Eye className="h-3 w-3" aria-hidden /> {t.watchedByMe || !t.watchedBy ? "In the Live view" : `Watched by ${t.watchedBy}`}
                </Pill>
              </p>
            )}
            {lost && (
              <p className="rounded-lg bg-[#FBE7E3] px-3 py-2 text-sm text-[#96291A]">
                The headset isn&apos;t answering. If it stays silent for {Math.round(XR_LIMITS.lost / 60)} minutes the job ends by itself.
              </p>
            )}
            {d.left && (
              <p className="rounded-lg bg-[#FBF0D6] px-3 py-2 text-sm text-[#6B4F0A]">
                Proving Ground was closed on the headset. Waiting a few seconds for its result.
              </p>
            )}
            {t.control === "stop" ? (
              <p className="text-sm text-[var(--ff-muted)]">Stopping. The result shows under Results to confirm in a few seconds.</p>
            ) : (
              <div className="mt-auto flex flex-wrap gap-2">
                {t.control === "pause" ? (
                  <Button variant="accent" size="sm" className="flex-1" busy={busy === `ctl-${t.id}`} onClick={() => onControl(t.id, "run")}>
                    <Play className="h-4 w-4" aria-hidden /> Resume
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" className="flex-1" busy={busy === `ctl-${t.id}`} onClick={() => onControl(t.id, "pause")}>
                    <Pause className="h-4 w-4" aria-hidden /> Pause
                  </Button>
                )}
                {t.watch ? (
                  <Button variant="outline" size="sm" className="flex-1" busy={busy === `watch-${t.id}`} onClick={() => onWatch(t.id, false)}>
                    <EyeOff className="h-4 w-4" aria-hidden /> Stop watching
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    disabled={!d.online}
                    busy={busy === `watch-${t.id}`}
                    onClick={() => onWatch(t.id, true)}
                  >
                    <Eye className="h-4 w-4" aria-hidden /> Watch
                  </Button>
                )}
                <Button variant="danger" size="sm" onClick={stop} aria-label={`Stop ${t.firstName}'s job`}>
                  <Square className="h-4 w-4" aria-hidden /> Stop
                </Button>
              </div>
            )}
          </>
        ) : d.online ? (
          <div className="mt-auto space-y-2">
            <label className="block text-xs font-bold text-[var(--ff-muted)]" htmlFor={`job-${d.id}`}>
              Job
            </label>
            <select id={`job-${d.id}`} className={cn(inputClass, "py-2")} value={job} onChange={(e) => setJob(e.target.value)}>
              {XR_SCENARIOS.map((s) => (
                <option key={s.module} value={s.module}>
                  {s.label}
                </option>
              ))}
            </select>
            <Button variant="accent" size="sm" className="w-full" busy={busy === `start-${d.id}`} onClick={() => onStart(job)}>
              <Play className="h-4 w-4" aria-hidden /> Start the job
            </Button>
          </div>
        ) : (
          <div className="mt-auto space-y-2">
            <p className="text-sm text-[var(--ff-muted)]">
              {d.left
                ? "Proving Ground was closed on this headset. Open it again to start a job."
                : `Not seen for ${ago(d.unseenSeconds)}. Check it's on, the simulator is open and it has Wi-Fi.`}
            </p>
            {pairing ? (
              <form method="post"
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await onPairAgain(code)) {
                    setCode("");
                    setPairing(false);
                  }
                }}
              >
                <input
                  aria-label={`New code showing on ${d.name}`}
                  className={cn(inputClass, "py-1.5 font-mono uppercase tracking-[0.25em]")}
                  maxLength={7}
                  placeholder="CODE"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  busy={busy === `pair-${d.id}`}
                  disabled={code.replace(/[\s-]/g, "").length !== 6}
                >
                  Pair
                </Button>
              </form>
            ) : (
              <button
                type="button"
                className="text-left text-sm font-semibold text-[var(--ff-ink)] underline"
                onClick={() => setPairing(true)}
              >
                Showing a pairing code again? Type its new code
              </button>
            )}
            {pairing && (
              <p className="text-xs text-[var(--ff-subtle)]">
                It stays {d.name}, stays with {holder}, and a running job carries on.
              </p>
            )}
          </div>
        )}

        {!t && (
          <div className="border-t border-[var(--ff-line-soft)] pt-3">
            {ready.length > 0 ? (
              <form method="post"
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (pickNext) onNext(pickNext);
                }}
              >
                <div className="min-w-0 flex-1">
                  <label className="mb-1 block text-xs font-bold text-[var(--ff-muted)]" htmlFor={`next-${d.id}`}>
                    Next learner
                  </label>
                  <select id={`next-${d.id}`} className={cn(inputClass, "py-1.5")} value={pickNext} onChange={(e) => setNext(e.target.value)}>
                    {ready.map((l) => (
                      <option key={l.enrollmentId} value={l.enrollmentId}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit" variant="outline" size="sm" busy={busy === `next-${d.id}`} disabled={!pickNext}>
                  Pass it on
                </Button>
              </form>
            ) : (
              <p className="text-xs text-[var(--ff-subtle)]">Nobody else is ready for a headset right now.</p>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Giving out a headset
 * ------------------------------------------------------------------------ */

function AssignPanel({
  orgSlug,
  free: freeList,
  elsewhere,
  learners,
  ready,
  waitingForGuardian,
  busy,
  preselect,
  onAssign,
}: {
  orgSlug: string;
  free: XrFreeDevice[];
  /** Headsets with learners in other classes. */
  elsewhere: XrElsewhereDevice[];
  learners: Learner[];
  /** Signed, a guardian's OK if under 18, and no headset yet. */
  ready: Learner[];
  /** Signed, but under 18 and waiting for a guardian's OK. */
  waitingForGuardian: Learner[];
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
  // The headset just handed back in this class first (it's the one in hand), then the most recently returned.
  const free = [...freeList].sort(
    (a, b) =>
      Number(b.returnedHere) - Number(a.returnedHere) ||
      (b.returnedAt ?? "").localeCompare(a.returnedAt ?? "") ||
      Number(b.online) - Number(a.online) ||
      a.name.localeCompare(b.name)
  );
  const pickDevice = free.some((d) => d.id === deviceId) ? deviceId : free[0]?.id ?? "";
  const pickWho = ready.some((l) => l.enrollmentId === who) ? who : ready[0]?.enrollmentId ?? "";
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
    <Panel className="border-dashed p-5" ref={panelRef}>
      <SectionHead title="Give out a headset" count={free.length ? `${free.length} free` : ""}>
        One of the organization&apos;s headsets, to a learner who has signed the headset agreement.
      </SectionHead>
      {free.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--ff-muted)]">
          Every headset is out.{" "}
          {elsewhere.length > 0
            ? "Ask the class that has one to hand it back, or take it back on the "
            : "Pair a new one on the "}
          <Link href={orgPath(orgSlug, "manage/headsets")} className="font-semibold underline">
            Headsets page
          </Link>
          .
        </p>
      ) : ready.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--ff-muted)]">
          {learners.length > 0 && waitingForGuardian.length > 0
            ? "Nobody is ready for a headset yet."
            : "Nobody is ready for a headset yet: learners sign the agreement first."}
        </p>
      ) : (
        <form method="post"
          className="mt-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onAssign(pickDevice, pickWho)) setWho("");
          }}
        >
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--ff-muted)]" htmlFor="xr-give-headset">
              Headset
            </label>
            <select id="xr-give-headset" ref={headsetRef} className={inputClass} value={pickDevice} onChange={(e) => setDeviceId(e.target.value)}>
              {free.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.online ? "" : " (offline)"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--ff-muted)]" htmlFor="xr-give-learner">
              Learner
            </label>
            <select id="xr-give-learner" className={inputClass} value={pickWho} onChange={(e) => setWho(e.target.value)}>
              {ready.map((l) => (
                <option key={l.enrollmentId} value={l.enrollmentId}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="accent" size="sm" className="w-full" busy={busy} disabled={!pickDevice || !pickWho}>
            <Headset className="h-4 w-4" aria-hidden /> Give out
          </Button>
        </form>
      )}
      {waitingForGuardian.length > 0 && (
        <p className="mt-3 rounded-lg bg-[#FBF0D6] px-3 py-2 text-xs text-[#6B4F0A]">
          Needs a guardian&apos;s OK first: {waitingForGuardian.map((l) => l.label).join(", ")}. Learners under 18 get a headset once a
          parent or guardian has said yes.
        </p>
      )}
      {elsewhere.length > 0 && (
        <div className="mt-3 text-xs text-[var(--ff-muted)]">
          <p className="font-bold">With other classes</p>
          <ul className="mt-1 space-y-0.5">
            {elsewhere.map((d) => (
              <li key={d.id}>
                {d.name} · {d.className}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-xs text-[var(--ff-subtle)]">
        <Link href={orgPath(orgSlug, "manage/headsets")} className="underline">
          Pair, rename or take back headsets
        </Link>
      </p>
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * The class at a glance: who has signed, who has a headset, who has played
 * ------------------------------------------------------------------------ */

function RosterPanel({
  learners,
  signed,
  needsGuardian,
  devices,
  running,
  progress,
}: {
  learners: Learner[];
  signed: Set<string>;
  needsGuardian: Set<string>;
  devices: XrDeviceView[];
  running: XrTurnView[];
  progress: Map<string, XrLearnerSummary>;
}) {
  if (learners.length === 0) return null;
  const notSigned = learners.filter((l) => !signed.has(l.enrollmentId)).length;
  return (
    <Panel className="p-5">
      <SectionHead title="Class roster" count={learners.length}>
        Who has signed the agreement, who has a headset, and each person&apos;s confirmed jobs in this class.
        {notSigned > 0 && " Learners sign in their course: Proving Ground, at the top."}
      </SectionHead>
      <ul className="mt-3 divide-y divide-[var(--ff-line-soft)]">
        {learners.map((l) => {
          const dev = devices.find((d) => d.assignedEnrollmentId === l.enrollmentId);
          const playing = running.some((t) => t.enrollmentId === l.enrollmentId);
          const p = progress.get(l.enrollmentId);
          const guardian = needsGuardian.has(l.enrollmentId);
          const now = playing ? `Playing now${dev ? ` on ${dev.name}` : ""}` : dev ? `Has ${dev.name}` : null;
          const done = p
            ? [
                `${p.jobs} job${p.jobs === 1 ? "" : "s"}, ${p.finished} finished`,
                p.waiting ? `${p.waiting} to confirm` : "",
                p.last ? `last ${p.last.done ? "finished" : "not finished"} in ${mmss(p.last.seconds)}` : "",
              ]
                .filter(Boolean)
                .join(" · ")
            : null;
          const meta = [
            now,
            done ??
              (now
                ? null
                : !signed.has(l.enrollmentId)
                  ? "Hasn't signed the agreement"
                  : guardian
                    ? "Signed. Needs a guardian's OK before a headset"
                    : "Signed, no job yet"),
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={l.enrollmentId} className="flex items-center gap-3 py-2.5">
              <Avatar id={l.enrollmentId} name={l.label} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--ff-ink)]">{l.label}</p>
                <p className="text-xs leading-snug text-[var(--ff-muted)]">{meta}</p>
              </div>
              <div className="ml-auto flex-none">
                {playing ? (
                  <Pill tone="good">Playing</Pill>
                ) : !signed.has(l.enrollmentId) ? (
                  <Pill>Not signed</Pill>
                ) : guardian && !dev ? (
                  <Pill tone="warn">Needs a guardian&apos;s OK</Pill>
                ) : p?.last ? (
                  p.last.done ? (
                    <Pill tone="good">Finished</Pill>
                  ) : (
                    <Pill tone="bad">Not finished</Pill>
                  )
                ) : dev ? (
                  <Pill tone="warn">Ready</Pill>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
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
  deviceName,
  learners,
  busy,
  onConfirm,
  onDiscard,
}: {
  turn: XrTurnView;
  deviceName: string | null;
  learners: Learner[];
  busy: string | null;
  onConfirm: (enrollmentId: string) => void;
  onDiscard: () => void;
}) {
  const [who, setWho] = useState(t.enrollmentId);
  const known = learners.some((l) => l.enrollmentId === t.enrollmentId);
  const r = t.result;
  const whoLabel = learners.find((l) => l.enrollmentId === who)?.label ?? t.firstName;
  return (
    <Panel
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3 border-l-4 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
      style={{ borderLeftColor: r ? (r.done ? "#2FA35A" : "#C2362B") : "#F2A93B" }}
    >
      <Avatar id={who} name={whoLabel} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--ff-ink)]">{scenarioLabel(t.module)}</span>
          {r && (r.done ? <Pill tone="good">Finished</Pill> : <Pill tone="bad">Not finished</Pill>)}
          {t.late && <Pill tone="warn">{t.late === "reconnected" ? "Arrived after the headset reconnected" : "Arrived after the job ended"}</Pill>}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--ff-muted)]">
          <label htmlFor={`who-${t.id}`}>Played by</label>
          <select id={`who-${t.id}`} className={cn(inputClass, "w-auto py-1")} value={who} onChange={(e) => setWho(e.target.value)}>
            {!known && <option value={t.enrollmentId}>{t.firstName}</option>}
            {learners.map((l) => (
              <option key={l.enrollmentId} value={l.enrollmentId}>
                {l.label}
              </option>
            ))}
          </select>
          {deviceName && <span>on {deviceName}</span>}
        </div>
        {r && (
          <>
            <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--ff-muted)]">
              <div className="flex gap-1.5">
                <dd className="font-mono font-bold tabular-nums text-[var(--ff-ink)]">{mmss(r.seconds)}</dd>
                <dt>time</dt>
              </div>
              <div className="flex gap-1.5">
                <dd className="font-bold text-[var(--ff-ink)]">{r.hintsUsed}</dd>
                <dt>hint{r.hintsUsed === 1 ? "" : "s"}</dt>
              </div>
              <div className="flex gap-1.5">
                <dd className="font-bold text-[var(--ff-ink)]">{r.errors.length}</dd>
                <dt>mistake{r.errors.length === 1 ? "" : "s"}</dt>
              </div>
            </dl>
            {r.errors.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {r.errors.map((e, i) => (
                  <li key={`${e}-${i}`} className="rounded-md border border-[#F2C9C3] bg-[#FFF4F2] px-2 py-0.5 text-xs font-semibold text-[#A13A2F]">
                    {XR_ERROR_LABELS[e] ?? e}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        {who !== t.enrollmentId && <p className="mt-2 text-xs text-[#6B4F0A]">This result will be saved for the person you picked.</p>}
      </div>
      <div className="col-span-2 flex gap-2 sm:col-span-1 sm:flex-col">
        <Button variant="accent" size="sm" busy={busy === `confirm-${t.id}`} onClick={() => onConfirm(who)}>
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
  watchable,
  busy,
  onWatch,
}: {
  orgId: string;
  classId: string;
  turn: XrTurnView | null;
  device: XrDeviceView | null;
  watchable: XrTurnView[];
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

  const fresh = age != null && age <= 3;

  return (
    <div className="rounded-xl p-5 text-white" style={{ background: NAVY }}>
      <h2 className="text-lg font-semibold">Live view</h2>
      <p className="mt-1 text-sm text-white/70">
        The virtual lab only, as the learner sees it. Their room and camera are never sent, and nothing is recorded.
      </p>
      {turn ? (
        <div className="mt-4">
          <div className="relative aspect-video overflow-hidden rounded-lg border border-white/15 bg-[#070D1C]">
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={picture} alt={`Lab view from ${device?.name ?? "the headset"}`} className="h-full w-full object-contain" />
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-white/70">Waiting for the first picture…</p>
            )}
            <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-extrabold tracking-widest",
                  fresh ? "bg-[#E5483A]" : "bg-[#0F1E45]/85"
                )}
              >
                {fresh && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" aria-hidden />}
                {fresh ? "LIVE" : age == null ? "CONNECTING" : `${age} S OLD`}
              </span>
              <span className="rounded-md bg-[#070D1C]/75 px-2 py-0.5 font-mono text-xs tabular-nums text-white/90 backdrop-blur-sm">
                {mmss(turn.playedSeconds)}
              </span>
            </div>
          </div>
          <p className="mt-3 text-sm">
            <span className="font-semibold">{turn.firstName}</span> on {device?.name ?? "the headset"} · {scenarioLabel(turn.module)}
          </p>
          <p className="text-xs text-white/60">
            Watching stops by itself in {mmss(turn.watchSecondsLeft)}.
            {!turn.watchedByMe && turn.watchedBy ? ` Watched by ${turn.watchedBy} too: Stop watching ends it for both of you.` : ""}
          </p>
          <div className="mt-3 flex gap-2">
            {turn.watchSecondsLeft < 180 && (
              <Button variant="accent" size="sm" busy={busy === `watch-${turn.id}`} onClick={() => onWatch(turn.id, true)}>
                Keep watching
              </Button>
            )}
            <Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={() => onWatch(turn.id, false)}>
              <EyeOff className="h-4 w-4" aria-hidden /> Stop watching
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-white/20 bg-white/[0.04] px-4 py-6 text-center text-sm text-white/70">
          {watchable.length > 0 ? "Pick a running job to watch its lab view here." : "When a job is running, press Watch to see its lab view here."}
          <span className="mt-1 block text-xs text-white/70">Watching lasts 10 minutes at a time and stops when you leave this page.</span>
          {watchable.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {watchable.map((t) => (
                <Button key={t.id} variant="accent" size="sm" busy={busy === `watch-${t.id}`} onClick={() => onWatch(t.id, true)}>
                  <Eye className="h-4 w-4" aria-hidden /> Watch {t.firstName}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
