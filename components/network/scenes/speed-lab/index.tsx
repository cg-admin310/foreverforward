"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, useSceneView, type SceneTask } from "../shared";
import type { SceneProps } from "../theme";
import { COPY } from "./copy";
import {
  ACTIVITIES,
  BASE_PING,
  PLANS,
  duration,
  mbps,
  nextPlan,
  simulate,
  type ActivityId,
  type Audience,
  type Plan,
  type PlanId,
  type Result,
} from "./model";
import { SpeedFlat, Meters } from "./view-flat";

const Speed3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface SpeedViewProps {
  plan: Plan;
  active: ActivityId[];
  result: Result;
  audience: Audience;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onToggle: (id: ActivityId) => void;
  /** Switches to the next plan, as tapping a lane does. */
  onCyclePlan: () => void;
}

function insight(plan: Plan, active: ActivityId[], result: Result, last: ActivityId | "plan" | null): string {
  const o = result.outcomes;
  const t = COPY.panel.insight;
  const others = (id: ActivityId) =>
    ACTIVITIES.filter((a) => active.includes(a.id) && a.id !== id && (id === "live" ? a.up > 0 : a.down > 0)).map((a) =>
      a.short.toLowerCase()
    );
  if (o.live && !o.live.ok) {
    return t.liveStarved(mbps(plan.up), others("live").join(COPY.panel.and), mbps(o.live.up));
  }
  if (o.match && !o.match.ok) {
    const byDownload = !!o.game && result.usedDown >= plan.down - 0.01;
    return t.lag(byDownload ? t.hogDownload : t.hogUpload, byDownload ? t.laneDownload : t.laneUpload, BASE_PING, result.pingMs);
  }
  if (o.show && !o.show.ok) return t.showStarved;
  if (o.call && !o.call.ok) return t.callStarved;
  if (last === "post" && o.post) return t.post(plan.name, duration(o.post.seconds!));
  if (o.game && (last === "game" || last === "plan")) {
    return t.game(mbps(o.game.down), Math.round(o.game.down / 8), duration(o.game.seconds!));
  }
  if (last === "match" && o.match) return t.match;
  if (last === "live" && o.live) return t.live;
  return plan.note;
}

export default function SpeedLabScene({ brand, palette, config, onEvent }: SceneProps) {
  const audience: Audience = config?.audience === "adult" ? "adult" : "teen";
  const { view, setView, support } = useSceneView();
  const [planId, setPlanId] = useState<PlanId>("basic");
  const [active, setActive] = useState<ActivityId[]>(["game"]);
  const [last, setLast] = useState<ActivityId | "plan" | null>("game");
  const [timed, setTimed] = useState<PlanId[]>(["basic"]);
  const [sawLag, setSawLag] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});

  const plan = PLANS.find((p) => p.id === planId)!;
  const result = useMemo(() => simulate(plan, active), [plan, active]);

  const mark = (id: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  const check = (nextPlan: Plan, nextActive: ActivityId[], nextTimed: PlanId[]) => {
    const r = simulate(nextPlan, nextActive);
    if (nextTimed.length === PLANS.length) mark("times");
    if (r.outcomes.live?.ok && r.outcomes.post) mark("creator");
    const lagNow = !!r.outcomes.match && !r.outcomes.match.ok;
    if (lagNow) setSawLag(true);
    if ((sawLag || lagNow) && r.outcomes.match?.ok) mark("lag");
  };

  const choosePlan = (id: PlanId) => {
    const p = PLANS.find((x) => x.id === id)!;
    setPlanId(id);
    setLast("plan");
    const nextTimed = active.includes("game") && !timed.includes(id) ? [...timed, id] : timed;
    setTimed(nextTimed);
    check(p, active, nextTimed);
  };

  const cyclePlan = () => choosePlan(nextPlan(planId).id);

  const toggle = (id: ActivityId) => {
    const next = active.includes(id) ? active.filter((a) => a !== id) : [...active, id];
    setActive(next);
    setLast(active.includes(id) ? null : id);
    const nextTimed = id === "game" && next.includes("game") && !timed.includes(planId) ? [...timed, planId] : timed;
    setTimed(nextTimed);
    check(plan, next, nextTimed);
  };

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {COPY.toolbar.plan}
      </span>
      {PLANS.map((p) => (
        <SceneButton key={p.id} palette={palette} active={p.id === planId} onClick={() => choosePlan(p.id)} aria-pressed={p.id === planId}>
          {p.name}
          <span className="font-normal opacity-75">{COPY.toolbar.speeds(mbps(p.down), mbps(p.up))}</span>
        </SceneButton>
      ))}
    </>
  );

  const panel = (
    <>
      <PanelText palette={palette} title={COPY.panel.title(plan.name, mbps(plan.down), mbps(plan.up))}>
        <p>{insight(plan, active, result, last)}</p>
      </PanelText>
      <div>
        <p className="mb-2 text-sm font-semibold" style={{ color: palette.muted }}>
          {COPY.panel.happening}
        </p>
        <ul className="space-y-1.5">
          {ACTIVITIES.map((a) => {
            const on = active.includes(a.id);
            const o = result.outcomes[a.id];
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => toggle(a.id)}
                  aria-pressed={on}
                  className="flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-sm"
                  style={{ borderColor: on ? a.color : palette.line, background: on ? palette.raised : "transparent" }}
                >
                  <span
                    className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                    style={on ? { background: a.color, borderColor: a.color, color: palette.bg } : { borderColor: palette.line }}
                    aria-hidden
                  >
                    {on && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold" style={{ color: palette.text }}>
                      {a.label[audience]}
                    </span>
                    {o && (
                      <span className="block text-xs" style={{ color: o.ok ? palette.ok : palette.danger }}>
                        {o.status}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs" style={{ color: palette.muted }}>
          {COPY.panel.disclaimer}
        </p>
      </div>
    </>
  );

  const tasks: SceneTask[] = [
    { id: "times", label: COPY.tasks.times, done: !!done.times },
    { id: "creator", label: COPY.tasks.creator, done: !!done.creator },
    { id: "lag", label: COPY.tasks.lag, done: !!done.lag },
  ];

  const viewProps: SpeedViewProps = {
    plan,
    active,
    result,
    audience,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onToggle: toggle,
    onCyclePlan: cyclePlan,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Speed3D {...viewProps} />
          <div className="pointer-events-none absolute left-2 top-2 w-[min(280px,calc(100%-16px))] sm:left-3 sm:top-3">
            <div className="rounded-xl border px-3 py-2.5 backdrop-blur-md" style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)" }}>
              <Meters {...viewProps} compact />
            </div>
          </div>
        </>
      ) : (
        <SpeedFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}
