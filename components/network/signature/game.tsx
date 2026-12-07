"use client";

// The game layer's player UI: a level chip in the header, a short "+XP" note,
// one celebration when a level, a chapter badge or a challenge clear lands,
// and the progress panel (machine, badges, class leaderboard). For courses
// without points it shows the career ladder instead.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { Check, Lock, Trophy, Zap } from "lucide-react";
import { recordSceneEvent } from "@/lib/actions/network/learning";
import {
  BOSS_PAR_SECONDS,
  MACHINE_PARTS,
  XP,
  partGlows,
  type GameState,
  type LadderRung,
  type LeaderRow,
  type MachinePart,
  type XpGain,
} from "@/lib/network/game";
import type { SceneEvent, ScenePalette } from "@/components/network/scenes/theme";
import { useSceneSupport } from "@/components/network/scenes/shared";
import { cn } from "@/lib/utils";

const Machine3D = dynamic(() => import("./machine-3d"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-xl bg-[var(--stage-raised)]" />,
});

/* ----------------------------------------------------------------------------
 * Context: anything in the player can report points, and scenes report events
 * ------------------------------------------------------------------------- */

interface GameApi {
  report: (gain: XpGain | null | undefined) => void;
  sceneEvent: (itemId: string, event: SceneEvent) => void;
}

const GameContext = createContext<GameApi | null>(null);

/** Report points from a server action's result. Does nothing outside a game-mode course. */
export function useXpReport(): (gain: XpGain | null | undefined) => void {
  const api = useContext(GameContext);
  return api?.report ?? noop;
}
/** Send a scene's task or challenge result to the server, if this course keeps points. */
export function useSceneEvents(): ((itemId: string, event: SceneEvent) => void) | null {
  return useContext(GameContext)?.sceneEvent ?? null;
}
function noop() {}

/** What the celebration shows: the points that landed and, for a challenge, how the clear went. */
export type MomentGain = XpGain & {
  /** Set when these points came from clearing a scene's timed challenge (`itemId` is its step). */
  challenge?: { seconds: number; bonus: boolean; itemId?: string };
};

export function useGame(initial: (GameState & { leaderboard: LeaderRow[] | null }) | null, orgId: string, enrollmentId: string) {
  const [game, setGame] = useState(initial);
  const [toast, setToast] = useState<{ id: number; points: number } | null>(null);
  const [moment, setMoment] = useState<MomentGain | null>(null);

  const report = useCallback(
    // `clearedIn` is the challenge time, in seconds, when the points are for
    // clearing one, and `itemId` the challenge's step. The game state that
    // comes with the points says which challenges are cleared, so the
    // machine's parts light up from here.
    (gain: XpGain | null | undefined, clearedIn?: number, itemId?: string) => {
      if (!gain || !initial) return;
      setGame((prev) =>
        prev
          ? {
              ...prev,
              ...gain.game,
              leaderboard: prev.leaderboard?.map((r) => (r.you ? { ...r, xp: gain.game.xp } : r)) ?? null,
            }
          : prev
      );
      setToast({ id: Date.now(), points: gain.points });
      if (clearedIn !== undefined) {
        // The speed bonus is in these points if they come to more than the clear alone,
        // or to just the bonus (the clear itself was paid out on an earlier run).
        const bonus = gain.points >= XP.boss + XP.bossFast || gain.points === XP.bossFast;
        setMoment({ ...gain, challenge: { seconds: clearedIn, bonus, itemId } });
      } else if (gain.levelUp || gain.badge) {
        setMoment(gain);
      }
    },
    [initial]
  );
  const sceneEvent = useCallback(
    (itemId: string, event: SceneEvent) => {
      if (!initial) return;
      // Points for scene tasks are a bonus: if this doesn't reach the server
      // the learner carries on, and nothing else waits on it.
      void recordSceneEvent(orgId, enrollmentId, itemId, event)
        .then((res) => {
          if (res.success) {
            const cleared = event.type === "challenge-complete";
            report(res.data?.gain, cleared ? event.seconds : undefined, cleared ? itemId : undefined);
          }
        })
        .catch(() => {});
    },
    [initial, orgId, enrollmentId, report]
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const api = useMemo<GameApi | null>(() => (initial ? { report, sceneEvent } : null), [initial, report, sceneEvent]);
  return { game, toast, moment, closeMoment: () => setMoment(null), api };
}

export function GameProvider({ api, children }: { api: GameApi | null; children: React.ReactNode }) {
  return <GameContext.Provider value={api}>{children}</GameContext.Provider>;
}

/* ----------------------------------------------------------------------------
 * Pieces
 * ------------------------------------------------------------------------- */

const subscribeNoop = () => () => {};

/**
 * Renders on top of the page. The stage is shifted with a CSS transform, which
 * would trap `position: fixed` overlays inside it, so overlays portal to the
 * body and carry the stage's color variables with them.
 */
export function StagePortal({ style, className, children }: { style: React.CSSProperties; className?: string; children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <div style={style} className={cn("text-[var(--stage-text)]", className)}>
      {children}
    </div>,
    document.body
  );
}

export function LevelChip({ game, onOpen }: { game: GameState; onOpen: () => void }) {
  const pct = Math.round(game.level.progress * 100);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex items-center gap-2.5 rounded-lg border border-[var(--stage-line)] px-3 py-1.5 text-left"
      aria-label={`Level ${game.level.level}, ${game.level.title}, ${game.xp} points. Open your progress.`}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--stage-signal)] text-sm font-extrabold text-[var(--stage-bg)]">
        {game.level.level}
      </span>
      <span className="hidden lg:block">
        <span className="block text-xs font-semibold leading-tight">{game.level.title}</span>
        <span className="mt-1 block h-1 w-20 overflow-hidden rounded-full bg-[var(--stage-raised)]">
          <span className="block h-full bg-[var(--stage-signal)] transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </span>
      </span>
      <span className="text-sm font-semibold tabular-nums">{game.xp} XP</span>
    </button>
  );
}

export function XpToast({ toast }: { toast: { id: number; points: number } | null }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-6 right-6 z-40">
      {toast && (
        <span
          key={toast.id}
          className="block animate-[ffXp_2.2s_ease-out_forwards] rounded-full bg-[var(--stage-signal)] px-4 py-2 text-sm font-extrabold text-[var(--stage-bg)] shadow-lg motion-reduce:animate-none"
        >
          +{toast.points} XP
        </span>
      )}
      <style>{`@keyframes ffXp{0%{opacity:0;transform:translateY(12px)}12%{opacity:1;transform:translateY(0)}80%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}`}</style>
    </div>
  );
}

function partsEarned(game: GameState): Set<MachinePart> {
  return new Set(game.chapters.filter((c) => c.done && c.part).map((c) => c.part!.id));
}

/** Which chapter earns each part, for the machine's hover label. */
function earnedIn(game: { chapters: { title: string; part?: { id: string } | null }[] }) {
  return Object.fromEntries(game.chapters.filter((c) => c.part).map((c) => [c.part!.id, c.title]));
}

/** "Power core" to "power core" mid-sentence, leaving "AI mind" alone. */
function midSentence(label: string): string {
  return /^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;
}

/** After a challenge clear: which part of the machine now glows, or will once it's built. */
function glowNote(gain: MomentGain): string | null {
  const id = gain.challenge?.itemId;
  const challenge = id ? gain.game.challenges?.find((c) => c.itemId === id) : undefined;
  const chapter = challenge ? gain.game.chapters.find((c) => c.id === challenge.chapterId) : undefined;
  if (!chapter?.part) return null;
  const part = midSentence(chapter.part.label);
  return chapter.done ? ` Your ${part} glows on your machine now.` : ` Your ${part} will glow when you build it.`;
}

/** "a Builder", "an Engineer": level titles read as a sentence need the right article. */
function withArticle(title: string): string {
  return `${/^[aeiou]/i.test(title) ? "an" : "a"} ${title}`;
}

/** A time on the clock: 90 seconds is "1:30". */
function asClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The one celebration: a new level, a finished chapter and the part it unlocks, or a cleared challenge. */
export function Moment({ gain, palette, accent, onClose }: { gain: MomentGain; palette: ScenePalette; accent: string; onClose: () => void }) {
  const support = useSceneSupport();
  const cleared = gain.challenge;
  // The line under the heading: which chapter, or how fast.
  const subject = gain.badge ? gain.badge.title : cleared ? `In ${asClock(cleared.seconds)}` : null;
  const also = gain.levelUp ? ` And you reached level ${gain.levelUp.level}, ${gain.levelUp.title}.` : null;
  const part = gain.badge?.part ? MACHINE_PARTS.find((p) => p.label === gain.badge?.part)?.id : undefined;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="moment-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] text-center"
      >
        {gain.badge && (
          <div className="h-56 bg-[var(--stage-bg)]">
            {support.ready && support.webgl ? (
              <Machine3D
                parts={partsEarned(gain.game)}
                earnedIn={earnedIn(gain.game)}
                highlight={part}
                glows={partGlows(gain.game)}
                palette={palette}
                accent={accent}
                reducedMotion={support.reducedMotion}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[var(--stage-muted)]">
                <Trophy className="h-12 w-12" aria-hidden />
              </div>
            )}
          </div>
        )}
        <div className="p-6">
          <p className="text-sm font-semibold text-[var(--stage-signal)]">+{gain.points} XP</p>
          <h2 id="moment-title" className="mt-1 font-[family-name:var(--font-ff-display)] text-4xl font-extrabold leading-tight">
            {gain.badge ? "Chapter complete" : cleared ? "Challenge cleared" : `Level ${gain.levelUp!.level}`}
          </h2>
          {subject && <p className="mt-1 text-lg font-semibold leading-snug">{subject}</p>}
          <p className="mt-2 text-[var(--stage-muted)]">
            {gain.badge?.part
              ? `New part for your machine: ${gain.badge.part}.`
              : cleared
                ? cleared.bonus
                  ? `That's under ${asClock(BOSS_PAR_SECONDS)}, so you earned the speed bonus.`
                  : `No speed bonus this time. That was for under ${asClock(BOSS_PAR_SECONDS)}.`
                : gain.levelUp
                  ? `You're ${withArticle(gain.levelUp.title)} now.`
                  : null}
            {cleared && !gain.badge ? glowNote(gain) : null}
            {gain.badge || cleared ? also : null}
          </p>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="mt-6 rounded-lg bg-[var(--stage-signal)] px-5 py-2.5 font-semibold text-[var(--stage-bg)]"
          >
            Keep going
          </button>
        </div>
      </div>
    </div>
  );
}

/** Top of the outline drawer: the member's machine, badges and class standings. */
export function ProgressPanel({
  game,
  ladder,
  palette,
  accent,
  machine = true,
}: {
  game: (GameState & { leaderboard: LeaderRow[] | null }) | null;
  ladder: LadderRung[] | null;
  palette: ScenePalette;
  accent: string;
  /** Show the 3D machine. Off where the page already shows it (the finished screen). */
  machine?: boolean;
}) {
  const support = useSceneSupport();
  if (ladder) return <Ladder rungs={ladder} />;
  if (!game) return null;
  const earned = partsEarned(game);
  const glows = partGlows(game);
  const pct = Math.round(game.level.progress * 100);
  return (
    <section aria-label="Your progress" className="mb-6 space-y-5">
      <div>
        <div className="flex items-baseline justify-between">
          <p className="font-semibold">
            Level {game.level.level}, {game.level.title}
          </p>
          <p className="text-sm tabular-nums text-[var(--stage-muted)]">{game.xp} XP</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--stage-raised)]">
          <div className="h-full bg-[var(--stage-signal)]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-[var(--stage-muted)]">
          {game.level.next ? `${game.level.next - game.xp} XP to the next level` : "Top level reached"}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-[var(--stage-muted)]">Your machine</p>
        {machine && (
          <div className="h-48 overflow-hidden rounded-xl border border-[var(--stage-line)] bg-[var(--stage-bg)]">
            {support.ready && support.webgl ? (
              <Machine3D
                parts={earned}
                earnedIn={earnedIn(game)}
                glows={glows}
                palette={palette}
                accent={accent}
                reducedMotion={support.reducedMotion}
              />
            ) : null}
          </div>
        )}
        <ul className="mt-2 space-y-1">
          {game.chapters.map((c) => (
            <li key={c.id} className="flex items-center gap-2 text-sm">
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                  c.done ? "bg-[var(--stage-signal)] text-[var(--stage-bg)]" : "border border-[var(--stage-line)] text-[var(--stage-muted)]"
                )}
                aria-hidden
              >
                {c.done ? <Check className="h-3 w-3" strokeWidth={3} /> : <Lock className="h-2.5 w-2.5" />}
              </span>
              <span className={c.done ? "" : "text-[var(--stage-muted)]"}>
                {c.part?.label}
                <span className="text-[var(--stage-muted)]"> from {c.title}</span>
                {c.part && glows[c.part.id] && (
                  <span className="ml-1.5 inline-flex items-center gap-0.5 whitespace-nowrap text-xs font-semibold text-[var(--stage-signal)]">
                    <Zap className="h-3 w-3" aria-hidden />
                    {glows[c.part.id] === "fast" ? "Challenge cleared fast" : "Challenge cleared"}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {game.leaderboard && game.leaderboard.length > 1 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-[var(--stage-muted)]">Your class</p>
          <ol className="space-y-1">
            {game.leaderboard.map((r) => (
              <li
                key={`${r.rank}-${r.name}`}
                className={cn("flex items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm", r.you && "bg-[var(--stage-raised)] font-semibold")}
              >
                <span className="w-5 text-right tabular-nums text-[var(--stage-muted)]">{r.rank}</span>
                <span className="flex-1 truncate">{r.you ? `${r.name} (you)` : r.name}</span>
                <span className="tabular-nums">{r.xp}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

/** The Father Forward career ladder: each rung lights when its chapter is done. */
export function Ladder({ rungs, title = "Your career ladder" }: { rungs: LadderRung[]; title?: string }) {
  const lit = rungs.filter((r) => r.lit).length;
  return (
    <section aria-label={title} className="mb-6">
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-[var(--stage-muted)]">
          {lit} of {rungs.length}
        </p>
      </div>
      <ol className="mt-3 flex flex-col-reverse gap-1.5">
        {rungs.map((r, i) => (
          <li
            key={r.title}
            className={cn(
              "rounded-lg border px-3 py-2.5",
              r.lit ? "border-[var(--stage-signal)] bg-[var(--stage-raised)]" : "border-[var(--stage-line)]"
            )}
          >
            <p className={cn("flex items-center gap-2 text-sm font-semibold", !r.lit && "text-[var(--stage-muted)]")}>
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]",
                  r.lit ? "bg-[var(--stage-signal)] text-[var(--stage-bg)]" : "border border-[var(--stage-line)]"
                )}
                aria-hidden
              >
                {r.lit ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
              </span>
              {r.title}
            </p>
            <p className="mt-1 pl-7 text-xs leading-relaxed text-[var(--stage-muted)]">{r.does}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * The career ladder in the player's header: one segment per rung, lit as its
 * chapter is finished, with the rung the current chapter climbs to. Opens the
 * progress drawer, where every rung is spelled out.
 */
export function LadderStrip({
  rungs,
  chapter,
  onOpen,
}: {
  rungs: LadderRung[];
  /** The chapter on screen (1-based); its rung is the one with the same number. */
  chapter: { number: number; total: number } | null;
  onOpen: () => void;
}) {
  const lit = rungs.filter((r) => r.lit).length;
  const current = chapter && chapter.total === rungs.length ? chapter.number - 1 : -1;
  const label = current >= 0 ? `Chapter ${chapter!.number} of ${chapter!.total}: ${rungs[current].title}` : "Your career ladder";
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Career ladder, ${lit} of ${rungs.length} rungs lit. ${label}. Open progress`}
      className="order-last min-w-0 basis-full rounded-md text-left md:order-none md:min-w-[240px] md:basis-auto"
    >
      <span className="flex gap-1" aria-hidden>
        {rungs.map((r, i) => (
          <span
            key={r.title}
            className={cn(
              "h-2 flex-1 rounded-full",
              r.lit ? "bg-[var(--stage-signal)]" : "bg-[var(--stage-raised)]",
              i === current && "ring-1 ring-[var(--stage-text)]"
            )}
          />
        ))}
      </span>
      <span className="mt-1.5 flex items-baseline justify-between gap-3 text-xs text-[var(--stage-muted)]" aria-hidden>
        <span className="truncate">{label}</span>
        <span className="shrink-0 tabular-nums">
          {lit} of {rungs.length} rungs
        </span>
      </span>
    </button>
  );
}
