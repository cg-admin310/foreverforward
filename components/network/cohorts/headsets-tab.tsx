"use client";

// The class's Headsets tab: pair Quest headsets running the Forever Forward
// data-center simulator, start a job for a learner, pause / resume / stop /
// watch it, and confirm the results. Shown only when the org has XR practice
// switched on. It asks the site for the class's headsets every 2 s while open.

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Headset, Pause, Play, Square } from "lucide-react";
import {
  confirmTurn,
  discardTurn,
  endXrSession,
  forgetHeadset,
  pairHeadset,
  renameHeadset,
  setTurnControl,
  setTurnWatch,
  startTurn,
} from "@/lib/actions/network/xr";
import { attempt } from "@/lib/network/report-error";
import {
  XR_ERROR_LABELS,
  XR_LIMITS,
  XR_SCENARIOS,
  scenarioLabel,
  shortName,
  type XrDeviceView,
  type XrResultBody,
  type XrState,
  type XrTurnView,
} from "@/lib/network/xr";
import type { ClassDashboard } from "@/lib/network/cohorts";
import type { ActionResult } from "@/lib/network/types";
import { Button, EmptyState, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const POLL_MS = 2000;
const PICTURE_MS = 1000;

const mmss = (s: number) => {
  const v = Math.max(0, Math.round(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};
const ago = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`);

interface Learner {
  enrollmentId: string;
  label: string;
}

export function HeadsetsTab({ orgId, data }: { orgId: string; data: ClassDashboard }) {
  const classId = data.cohort.id;
  const learners: Learner[] = data.learners
    .map((l) => ({ enrollmentId: l.enrollmentId, label: shortName(l.name) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const learnerLabel = (id: string) => learners.find((l) => l.enrollmentId === id)?.label;

  const [state, setState] = useState<XrState | null>(null);
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/network/xr/state?org=${encodeURIComponent(orgId)}&class=${encodeURIComponent(classId)}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(String(res.status));
      setState((await res.json()) as XrState);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [orgId, classId]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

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
  const turnById = new Map(turns.map((t) => [t.id, t]));
  const watching = turns.find((t) => t.status === "in_progress" && t.watch) ?? null;
  const toConfirm = turns.filter((t) => t.status === "awaiting_confirmation");
  const earlier = turns.filter((t) => t.status !== "in_progress" && t.status !== "awaiting_confirmation");
  const onlineCount = devices.filter((d) => d.online).length;
  const playing = turns.filter((t) => t.status === "in_progress").length;

  const endSession = async () => {
    if (!window.confirm("End the class session? Running jobs stop and every headset goes back to its pairing screen.")) return;
    const res = await act("end", () => endXrSession(orgId, classId));
    if (res.success) setEnded(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ff-muted)]">
          {state ? (
            <>
              {onlineCount} headset{onlineCount === 1 ? "" : "s"} online · {playing} playing · {toConfirm.length} to confirm
            </>
          ) : (
            "Loading headsets…"
          )}
        </p>
        <Button variant="danger" size="sm" busy={busy === "end"} disabled={devices.length === 0} onClick={endSession}>
          End class session
        </Button>
      </div>

      {offline && <Notice tone="warn">Can&apos;t reach the site right now. Retrying every few seconds.</Notice>}
      {ended && devices.length === 0 && (
        <Notice tone="good">This class session has ended. The headsets went back to their pairing screen.</Notice>
      )}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-6">
          <section>
            <h2 className="text-lg font-semibold text-[#0F1E45]">Headsets</h2>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">
              Pick who plays and the job, then Start. Pause, Resume and Stop reach the headset within a few seconds.
            </p>
            <div className="mt-3 space-y-3">
              {state && devices.length === 0 ? (
                <EmptyState
                  icon={Headset}
                  title="No headset paired yet"
                  body="Open the simulator on a headset and type the code it shows under Pair a headset."
                />
              ) : (
                devices.map((d) => (
                  <DeviceCard
                    key={d.id}
                    device={d}
                    turn={d.currentTurnId ? turnById.get(d.currentTurnId) ?? null : null}
                    learners={learners}
                    busy={busy}
                    onStart={(enrollmentId, module) =>
                      act(`start-${d.id}`, () => startTurn(orgId, classId, { deviceId: d.id, enrollmentId, module, stage: 2 }))
                    }
                    onControl={(turnId, control) => act(`ctl-${turnId}`, () => setTurnControl(orgId, classId, turnId, control))}
                    onWatch={(turnId, watch) => act(`watch-${turnId}`, () => setTurnWatch(orgId, classId, turnId, watch))}
                    onRename={(name) => act(`rename-${d.id}`, () => renameHeadset(orgId, classId, d.id, name))}
                    onForget={() => act(`forget-${d.id}`, () => forgetHeadset(orgId, classId, d.id), `${d.name} was removed.`)}
                  />
                ))
              )}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#0F1E45]">Results to confirm</h2>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">
              Check the name is right (change it if someone else played), then Confirm. Discard a result that shouldn&apos;t count.
            </p>
            <div className="mt-3 space-y-2">
              {toConfirm.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#C2CADD] px-4 py-5 text-center text-sm text-[var(--ff-muted)]">
                  Nothing to confirm. Results show up here when a job ends.
                </p>
              ) : (
                toConfirm.map((t) => (
                  <ResultRow
                    key={t.id}
                    turn={t}
                    learners={learners}
                    busy={busy}
                    onConfirm={(enrollmentId) =>
                      act(`confirm-${t.id}`, () => confirmTurn(orgId, classId, t.id, enrollmentId))
                    }
                    onDiscard={() => {
                      if (window.confirm("Discard this result? It won't count for anyone.")) {
                        act(`discard-${t.id}`, () => discardTurn(orgId, classId, t.id));
                      }
                    }}
                  />
                ))
              )}
            </div>
            {earlier.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold text-[#0F1E45]">Earlier jobs ({earlier.length})</summary>
                <ul className="mt-2 divide-y divide-[#E4E8F2] rounded-lg border border-[#D5DBEA]">
                  {earlier.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2.5 text-sm">
                      <div>
                        <span className="font-medium text-[#0F1E45]">{learnerLabel(t.enrollmentId) ?? t.firstName}</span>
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
          <PairPanel
            devices={devices}
            busy={busy === "pair"}
            onPair={async (code, replaces) => {
              const res = await act("pair", () => pairHeadset(orgId, classId, code, replaces));
              if (res.success && res.data) {
                setEnded(false);
                setMessage({ tone: "good", text: `${res.data.name} is paired.` });
              }
              return res.success;
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * One headset
 * ------------------------------------------------------------------------ */

function DeviceCard({
  device: d,
  turn: t,
  learners,
  busy,
  onStart,
  onControl,
  onWatch,
  onRename,
  onForget,
}: {
  device: XrDeviceView;
  turn: XrTurnView | null;
  learners: Learner[];
  busy: string | null;
  onStart: (enrollmentId: string, module: string) => void;
  onControl: (turnId: string, control: "run" | "pause" | "stop") => void;
  onWatch: (turnId: string, watch: boolean) => void;
  onRename: (name: string) => void;
  onForget: () => void;
}) {
  const [who, setWho] = useState("");
  const [job, setJob] = useState(XR_SCENARIOS[0].module);
  const pick = who && learners.some((l) => l.enrollmentId === who) ? who : learners[0]?.enrollmentId ?? "";

  const status = d.online ? (
    <Pill tone="good">Online</Pill>
  ) : d.left ? (
    <Pill>App closed</Pill>
  ) : t ? (
    <Pill tone="bad">Not responding {ago(d.unseenSeconds)}</Pill>
  ) : (
    <Pill>Offline {ago(d.unseenSeconds)}</Pill>
  );

  const rename = () => {
    const name = window.prompt("Name for this headset (for example the number on its case):", d.name);
    if (name && name.trim()) onRename(name);
  };
  const forget = () => {
    const extra = t ? " Its running job ends without a result." : "";
    if (window.confirm(`Remove ${d.name}?${extra} The headset will show a new pairing code.`)) onForget();
  };
  const stop = () => {
    if (t && window.confirm(`Stop ${t.firstName}'s job? It's saved as not finished.`)) onControl(t.id, "stop");
  };

  return (
    <Panel className={cn("p-4", !d.online && !t && "opacity-75")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#0F1E45]">{d.name}</span>
          {status}
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={rename} busy={busy === `rename-${d.id}`}>
            Rename
          </Button>
          <Button variant="ghost" size="sm" onClick={forget} busy={busy === `forget-${d.id}`}>
            Remove
          </Button>
        </div>
      </div>

      {t ? (
        <div className="mt-3">
          <div className="flex items-start justify-between gap-3 rounded-lg bg-[#F4F6FB] px-3.5 py-2.5">
            <div>
              <p className="font-medium text-[#0F1E45]">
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
            <span className="font-mono text-lg tabular-nums text-[#0F1E45]" title="Time played (pauses not counted)">
              {mmss(t.playedSeconds)}
            </span>
          </div>
          {!d.online && !d.left && (
            <p className="mt-2 text-sm text-[#6B4F0A]">
              The headset isn&apos;t answering. If it stays silent for {Math.round(XR_LIMITS.lost / 60)} minutes the job ends by itself.
            </p>
          )}
          {d.left && <p className="mt-2 text-sm text-[var(--ff-muted)]">The app was closed. Waiting a few seconds for its result.</p>}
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
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!d.online}
                  busy={busy === `watch-${t.id}`}
                  onClick={() => onWatch(t.id, true)}
                >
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
        learners.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--ff-muted)]">Add learners to this class to start a job.</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select aria-label="Who plays" className={cn(inputClass, "w-auto py-1.5")} value={pick} onChange={(e) => setWho(e.target.value)}>
              {learners.map((l) => (
                <option key={l.enrollmentId} value={l.enrollmentId}>
                  {l.label}
                </option>
              ))}
            </select>
            <select aria-label="Job" className={cn(inputClass, "w-auto py-1.5")} value={job} onChange={(e) => setJob(e.target.value)}>
              {XR_SCENARIOS.map((s) => (
                <option key={s.module} value={s.module}>
                  {s.label}
                </option>
              ))}
            </select>
            <Button variant="primary" size="sm" busy={busy === `start-${d.id}`} disabled={!pick} onClick={() => onStart(pick, job)}>
              Start
            </Button>
          </div>
        )
      ) : (
        <p className="mt-3 text-sm text-[var(--ff-muted)]">
          {d.left
            ? `The app was closed on this headset. When it opens again, pair its new code as ${d.name}.`
            : `Not seen for ${ago(d.unseenSeconds)}. Check it's on, the app is open and it has Wi-Fi. Removed after ${Math.round(
                XR_LIMITS.forget / 60
              )} minutes offline.`}
        </p>
      )}
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Results
 * ------------------------------------------------------------------------ */

function ResultSummary({ result: r }: { result: XrResultBody }) {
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
        <h2 className="text-lg font-semibold text-[#0F1E45]">Live view</h2>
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
          <p className="mt-2 text-sm text-[#0F1E45]">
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
        <p className="mt-3 rounded-lg border border-dashed border-[#C2CADD] px-4 py-6 text-center text-sm text-[var(--ff-muted)]">
          Press Watch on a running headset to see its lab view here. Watching lasts 10 minutes at a time and stops when you leave
          this page.
        </p>
      )}
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Pairing
 * ------------------------------------------------------------------------ */

function PairPanel({
  devices,
  busy,
  onPair,
}: {
  devices: XrDeviceView[];
  busy: boolean;
  onPair: (code: string, replaces: string | null) => Promise<boolean>;
}) {
  const [code, setCode] = useState("");
  const [replaces, setReplaces] = useState<string | null>(null);
  const replaceable = devices.filter((d) => !d.online && !d.currentTurnId);
  const chosen = replaces !== null && (replaces === "" || replaceable.some((d) => d.id === replaces)) ? replaces : replaceable[0]?.id ?? "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await onPair(code, chosen || null)) {
      setCode("");
      setReplaces(null);
    }
  };

  return (
    <Panel className="p-4">
      <h2 className="text-lg font-semibold text-[#0F1E45]">Pair a headset</h2>
      <p className="mt-1 text-sm text-[var(--ff-muted)]">
        The headset shows a 6-letter code when the simulator starts. After an app restart it shows a new code: pair it as the
        headset it replaces to keep the same name.
      </p>
      <form onSubmit={submit} className="mt-3 space-y-2">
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
