"use client";

import { useEffect, useMemo, useState } from "react";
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
  soloSeconds,
  type Activity,
  type ActivityId,
  type Audience,
  type Lane,
  type Plan,
  type PlanId,
  type Result,
} from "./model";
import { SpeedFlat, Meters } from "./view-flat";

const Speed3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface SpeedViewProps {
  plan: Plan;
  active: ActivityId[];
  /** Includes whether traffic priority is on (`result.priority`). */
  result: Result;
  audience: Audience;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onToggle: (id: ActivityId) => void;
  /** Switches to the next plan, as tapping a lane does. */
  onCyclePlan: () => void;
}

/** What the learner did last: started something, changed plan, or flipped the router's setting. */
type Last = ActivityId | "plan" | "priority" | null;

/** A message that takes over the panel until the learner's next move. */
type Notice = { kind: "fixed"; why: string } | { kind: "sent" } | null;

/** How long a transfer that takes a second or two stays on screen before it's finished. */
const BRIEF_MS = 2500;

// When several things are squeezed, which one the panel explains first.
const EXPLAIN_FIRST: Record<Audience, ActivityId[]> = {
  adult: ["call", "show", "live", "match", "post", "game"],
  teen: ["live", "match", "show", "call", "post", "game"],
};

const activity = (id: ActivityId): Activity => ACTIVITIES.find((a) => a.id === id)!;

/** Why one squeezed activity is squeezed, in words. */
function explain(id: ActivityId, plan: Plan, active: ActivityId[], result: Result, audience: Audience): string {
  const t = COPY.panel.insight;
  const o = result.outcomes[id];
  // The lane with a queue in it. If both have one, the download is the bigger story.
  const lane: Lane = result.hog.down ? "down" : "up";
  const hog = result.hog[lane];
  const laneWord = lane === "down" ? t.laneDownload : t.laneUpload;
  switch (id) {
    case "live": {
      const others = ACTIVITIES.filter((a) => active.includes(a.id) && a.id !== "live" && a.up > 0).map((a) => a.noun);
      return t.liveStarved(mbps(plan.up), COPY.list(others), mbps(o.up));
    }
    case "match":
      return o.why === "delay" && hog ? t.lag[audience](activity(hog).noun, laneWord, BASE_PING, result.pingMs) : t.match;
    case "call":
      if (o.why !== "delay" || !hog) return t.callStarved;
      return lane === "up"
        ? t.callLateUpload(activity(hog).noun, mbps(plan.up))
        : t.callLate(activity(hog).noun, laneWord, BASE_PING, result.pingMs);
    case "show":
      return result.hog.down ? t.showCrowded(activity(result.hog.down).noun, mbps(o.down)) : t.showStarved;
    default: {
      // A transfer with no room left: traffic priority is on and what goes first fills the lane.
      const a = activity(id);
      const dir: Lane = a.direction ?? "up";
      const first = ACTIVITIES.filter((x) => x.kind === "steady" && active.includes(x.id) && x[dir] > 0).map((x) => x.noun);
      return t.waiting(COPY.list(first), mbps(dir === "down" ? plan.down : plan.up), dir === "down" ? t.laneDownload : t.laneUpload, a.noun);
    }
  }
}

function insight(
  plan: Plan,
  active: ActivityId[],
  result: Result,
  last: Last,
  audience: Audience,
  sent: boolean
): string {
  const o = result.outcomes;
  const t = COPY.panel.insight;
  // Something is squeezed: explain that. The thing just touched comes first.
  const squeezed = EXPLAIN_FIRST[audience].filter((id) => o[id] && !o[id].ok);
  if (squeezed.length) {
    const id = last && last !== "plan" && last !== "priority" && squeezed.includes(last) ? last : squeezed[0];
    return explain(id, plan, active, result, audience);
  }
  if (sent) return t.sent(plan.name, duration(soloSeconds("post", plan)));
  if (last === "priority") return result.priority ? t.priorityOn : t.priorityOff;
  if (last === "post" && o.post) return t.post[audience](plan.name, duration(o.post.seconds!));
  if (o.game && (last === "game" || last === "plan")) {
    // Eight bits to the byte. One decimal while the number is small: 100 Mbps is 12.5, not 13.
    const mb = o.game.down / 8;
    const text = t.game(mbps(o.game.down), mb < 20 ? Math.round(mb * 10) / 10 : Math.round(mb), duration(o.game.seconds!));
    return audience === "adult" ? `${text} ${t.gameWhen}` : text;
  }
  if (last === "match" && o.match) return t.match;
  if (last === "live" && o.live) return t.live;
  if (last === "call" && o.call) return t.call;
  if (last === "show" && o.show) return t.show;
  return plan.note;
}

type Cause = { kind: "plan" } | { kind: "priority" } | { kind: "toggle"; id: ActivityId };

/** One sentence on why a fix worked. */
function fixedWhy(cause: Cause, cleared: Activity[], before: Result, after: Result): string {
  const t = COPY.panel.fixed;
  if (cause.kind === "priority" && after.priority) {
    const transfers = ACTIVITIES.filter((a) => a.kind === "bulk" && after.outcomes[a.id]);
    const things = COPY.list(cleared.map((a) => a.noun));
    if (transfers.length !== 1) return t.priority(things, t.transfers);
    const [hog] = transfers;
    const was = duration(before.outcomes[hog.id]?.seconds ?? Infinity);
    const now = duration(after.outcomes[hog.id]?.seconds ?? Infinity);
    const why = t.priority(things, hog.noun);
    return was === now || was === COPY.time.never || now === COPY.time.never ? why : `${why} ${t.slower(hog.noun, was, now)}`;
  }
  if (cause.kind === "toggle") {
    const a = activity(cause.id);
    if (a.kind === "bulk" && !after.outcomes[a.id]) return t.pause(a.noun);
  }
  return t.other;
}

export default function SpeedLabScene({ brand, palette, config, onEvent }: SceneProps) {
  const audience: Audience = config?.audience === "adult" ? "adult" : "teen";
  const { view, setView, support } = useSceneView();
  // Adults start on their work call, which is clear. Teens start with the game downloading.
  const [planId, setPlanId] = useState<PlanId>("basic");
  const [active, setActive] = useState<ActivityId[]>(() => (audience === "adult" ? ["call"] : ["game"]));
  const [priority, setPriority] = useState(false);
  const [last, setLast] = useState<Last>(() => (audience === "adult" ? "call" : "game"));
  const [notice, setNotice] = useState<Notice>(null);
  // Plans the game download has been timed on.
  const [timed, setTimed] = useState<PlanId[]>(() => (audience === "adult" ? [] : ["basic"]));
  // The plan each activity was last seen squeezed on, until it runs well again.
  const [trouble, setTrouble] = useState<Partial<Record<ActivityId, PlanId>>>({});
  // Adults: the upload has run short with the call, the stream and the video upload all going.
  const [sawUploadShort, setSawUploadShort] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});

  const plan = PLANS.find((p) => p.id === planId)!;
  const result = useMemo(() => simulate(plan, active, { priority }), [plan, active, priority]);

  const mark = (id: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  /** Every move goes through here: work out what it changed, then what that earns. */
  const step = (cause: Cause, next: { plan?: Plan; active?: ActivityId[]; priority?: boolean }, nextLast: Last) => {
    const nextPlan = next.plan ?? plan;
    const nextActive = next.active ?? active;
    const nextPriority = next.priority ?? priority;
    const after = simulate(nextPlan, nextActive, { priority: nextPriority });
    const samePlan = nextPlan.id === plan.id;

    // What's squeezed now, and what has come good again without a change of plan.
    const nextTrouble = { ...trouble };
    const recovered: ActivityId[] = [];
    for (const a of ACTIVITIES) {
      const o = after.outcomes[a.id];
      if (!o) continue;
      if (!o.ok) {
        nextTrouble[a.id] = nextPlan.id;
        continue;
      }
      if (samePlan && nextTrouble[a.id] === nextPlan.id) recovered.push(a.id);
      delete nextTrouble[a.id];
    }

    // The success message: this move cleared something, the plan is the same, and nothing is left squeezed.
    const cleared = ACTIVITIES.filter((a) => result.outcomes[a.id]?.ok === false && after.outcomes[a.id]?.ok === true);
    const stillSqueezed = Object.values(after.outcomes).some((o) => !o.ok);
    const nextNotice: Notice =
      samePlan && cleared.length > 0 && !stillSqueezed ? { kind: "fixed", why: fixedWhy(cause, cleared, result, after) } : null;

    const nextTimed = nextActive.includes("game") && !timed.includes(nextPlan.id) ? [...timed, nextPlan.id] : timed;

    setPlanId(nextPlan.id);
    setActive(nextActive);
    setPriority(nextPriority);
    setLast(nextLast);
    setNotice(nextNotice);
    setTimed(nextTimed);
    setTrouble(nextTrouble);

    // Tasks tick on results, never on the press itself.
    const o = after.outcomes;
    if (nextTimed.length === PLANS.length) mark("times");
    if (audience === "teen") {
      if (o.live?.ok && o.post?.ok) mark("creator");
      if (recovered.includes("match")) mark("lag");
    } else {
      if (recovered.includes("call")) mark("call");
      const allThree = !!o.call && !!o.live && !!o.post;
      const uploadShort = allThree && (!o.live.ok || !o.post.ok || (!o.call.ok && after.full.up));
      if (uploadShort) setSawUploadShort(true);
      if (sawUploadShort && allThree && o.call.ok && o.live.ok && o.post.ok) mark("upload");
    }
  };

  const choosePlan = (id: PlanId) => step({ kind: "plan" }, { plan: PLANS.find((p) => p.id === id)! }, "plan");

  const cyclePlan = () => choosePlan(nextPlan(planId).id);

  const toggle = (id: ActivityId) => {
    const on = active.includes(id);
    step({ kind: "toggle", id }, { active: on ? active.filter((a) => a !== id) : [...active, id] }, on ? null : id);
  };

  const togglePriority = () => step({ kind: "priority" }, { priority: !priority }, "priority");

  // A transfer that takes a second or two is over before anything else feels
  // it, so it finishes on its own instead of holding the line forever.
  const briefKey = active.filter((id) => result.outcomes[id]?.brief).join(",");
  useEffect(() => {
    if (!briefKey) return;
    const ids = briefKey.split(",");
    const timer = setTimeout(() => {
      setActive((now) => now.filter((id) => !ids.includes(id)));
      setNotice((now) => (now?.kind === "fixed" ? now : { kind: "sent" }));
    }, BRIEF_MS);
    return () => clearTimeout(timer);
  }, [briefKey]);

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
        {notice?.kind === "fixed" ? (
          <p>
            <span className="font-semibold" style={{ color: palette.ok }}>
              {COPY.panel.fixed.title}
            </span>{" "}
            {notice.why}
          </p>
        ) : (
          <p>{insight(plan, active, result, last, audience, notice?.kind === "sent")}</p>
        )}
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
        <p className="mb-2 mt-4 text-sm font-semibold" style={{ color: palette.muted }}>
          {COPY.router.heading}
        </p>
        <button
          type="button"
          onClick={togglePriority}
          aria-pressed={priority}
          className="flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-sm"
          style={{ borderColor: priority ? palette.ok : palette.line, background: priority ? palette.raised : "transparent" }}
        >
          <span
            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border"
            style={priority ? { background: palette.ok, borderColor: palette.ok, color: palette.bg } : { borderColor: palette.line }}
            aria-hidden
          >
            {priority && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold" style={{ color: palette.text }}>
              {COPY.router.toggle}
            </span>
            <span className="block text-xs" style={{ color: priority ? palette.ok : palette.muted }}>
              {priority ? COPY.router.on : COPY.router.off}
            </span>
          </span>
        </button>
        <p className="mt-2 text-xs" style={{ color: palette.muted }}>
          {COPY.panel.disclaimer}
        </p>
      </div>
    </>
  );

  const tasks: SceneTask[] =
    audience === "adult"
      ? [
          { id: "call", label: COPY.tasks.adult.call, done: !!done.call },
          { id: "upload", label: COPY.tasks.adult.upload, done: !!done.upload },
          { id: "times", label: COPY.tasks.adult.times, done: !!done.times },
        ]
      : [
          { id: "times", label: COPY.tasks.teen.times, done: !!done.times },
          { id: "creator", label: COPY.tasks.teen.creator, done: !!done.creator },
          { id: "lag", label: COPY.tasks.teen.lag, done: !!done.lag },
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
        // The scene on top, the meters in their own band along the bottom, so
        // nothing sits over the globe, the lanes or a device.
        <div className="flex h-full flex-col">
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0">
              <Speed3D {...viewProps} />
            </div>
          </div>
          <div className="border-t px-3 py-2 sm:px-4 sm:py-2.5" style={{ borderColor: palette.line, background: palette.panel }}>
            <Meters {...viewProps} />
          </div>
        </div>
      ) : (
        <SpeedFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}
