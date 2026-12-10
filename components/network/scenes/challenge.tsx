"use client";

// One challenge for every lab that has a timed mode, so they all play by the
// same rules:
// - The clock and the time to beat sit on the stage, not in the side panel.
// - A wrong move costs time (WRONG_COST seconds), shown as it happens.
// - A hint is always there, but taking one gives up the speed bonus.
// - There's a real way to fail: run past the limit (clock plus penalties) and
//   the round is over.
// - Every new round is a new puzzle: labs draw their content from `round`.
// The server pays the clear once and the speed bonus only on the first clear
// inside the par (lib/actions/network/learning.ts), so the time reported here
// is the clock plus penalties, and never inside the par after a hint.

import { useCallback, useEffect, useRef, useState } from "react";
import { Lightbulb, Play, RotateCcw, Timer } from "lucide-react";
import { BOSS_PAR_SECONDS } from "@/lib/network/game";
import { PanelText, SceneButton, wallClock } from "./shared";
import { cue } from "./feedback";
import type { SceneEvent, ScenePalette } from "./theme";

/** Seconds a wrong move adds to the clock. */
export const WRONG_COST = 10;
/** Clock plus penalties past this, and the round is lost. */
export const LIMIT_SECONDS = 180;
/** The server gives no speed bonus for a clear shorter than this. */
const MIN_REPORT_SECONDS = 5;

export type ChallengePhase = "ready" | "running" | "won" | "failed";

export interface Challenge {
  phase: ChallengePhase;
  /** 0 before the first start, then 1, 2, 3...: draw this round's puzzle from it. */
  round: number;
  /** Seconds on the clock, without penalties. */
  elapsed: number;
  /** Seconds added by wrong moves this round. */
  penalty: number;
  /** Clock plus penalties: the time that counts. */
  total: number;
  /** Wrong moves this round. */
  mistakes: number;
  /** The clock (in seconds) at the last wrong move, or -1: the stage flashes the penalty for a moment. */
  lastWrongAt: number;
  /** True once a hint was taken this round (the speed bonus is gone). */
  hinted: boolean;
  /** True after the first clear: the bonus was decided then, so the par isn't shown again. */
  clearedOnce: boolean;
  par: number;
  limit: number;
  start: () => void;
  /** A wrong move: adds WRONG_COST seconds, plays the wrong cue, and can end the round. */
  wrong: () => void;
  /** Take a hint: the bonus is gone for this round. */
  hint: () => void;
  /** The puzzle is solved: reports the time and plays the win cue. */
  win: () => void;
  /** Back to the start screen without playing (for a lab's own "Back" button). */
  reset: () => void;
}

export function useChallenge(onEvent?: (event: SceneEvent) => void, opts?: { limit?: number }): Challenge {
  const limit = opts?.limit ?? LIMIT_SECONDS;
  const [phase, setPhase] = useState<ChallengePhase>("ready");
  const [round, setRound] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [penalty, setPenalty] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [lastWrongAt, setLastWrongAt] = useState(-1);
  const [hinted, setHinted] = useState(false);
  const [clearedOnce, setClearedOnce] = useState(false);
  const eventRef = useRef(onEvent);
  useEffect(() => {
    eventRef.current = onEvent;
  }, [onEvent]);

  // The clock stops while the page is hidden (a call came in, the app was switched),
  // and picks up where it left off.
  useEffect(() => {
    if (phase !== "running") return;
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = wallClock();
      else if (hiddenAt) {
        const away = wallClock() - hiddenAt;
        hiddenAt = 0;
        setStartedAt((t) => t + away);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [phase]);

  // The clock, and the limit: checked on every tick so a slow round ends on its own.
  useEffect(() => {
    if (phase !== "running") return;
    const tick = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const secs = Math.floor((wallClock() - startedAt) / 1000);
      setElapsed(secs);
      if (secs + penalty >= limit) {
        setPhase("failed");
        cue("fail");
      }
    }, 250);
    return () => clearInterval(tick);
  }, [phase, startedAt, penalty, limit]);

  const start = useCallback(() => {
    setRound((r) => r + 1);
    setStartedAt(wallClock());
    setElapsed(0);
    setPenalty(0);
    setMistakes(0);
    setLastWrongAt(-1);
    setHinted(false);
    setPhase("running");
    cue("start");
  }, []);

  const wrong = useCallback(() => {
    if (phase !== "running") return;
    const secs = Math.floor((wallClock() - startedAt) / 1000);
    const next = penalty + WRONG_COST;
    setMistakes((m) => m + 1);
    setPenalty(next);
    setElapsed(secs);
    setLastWrongAt(secs);
    if (secs + next >= limit) {
      setPhase("failed");
      cue("fail");
    } else {
      cue("wrong");
    }
  }, [phase, startedAt, penalty, limit]);

  const hint = useCallback(() => setHinted(true), []);

  const win = useCallback(() => {
    if (phase !== "running") return;
    const secs = Math.max(1, Math.floor((wallClock() - startedAt) / 1000));
    setElapsed(secs);
    setPhase("won");
    setClearedOnce(true);
    cue("done");
    const time = Math.max(MIN_REPORT_SECONDS, secs + penalty);
    eventRef.current?.({ type: "challenge-complete", seconds: hinted ? Math.max(time, BOSS_PAR_SECONDS + 1) : time });
  }, [phase, startedAt, penalty, hinted]);

  const reset = useCallback(() => setPhase("ready"), []);

  return {
    phase,
    round,
    elapsed,
    penalty,
    total: elapsed + penalty,
    mistakes,
    lastWrongAt,
    hinted,
    clearedOnce,
    par: BOSS_PAR_SECONDS,
    limit,
    start,
    wrong,
    hint,
    win,
    reset,
  };
}

const clock = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

/**
 * The clock on the stage while a round runs: the time that counts, the time
 * left for the bonus (or why it's gone), and a flash of each penalty. Place it
 * inside the stage (it positions itself top-right).
 */
export function ChallengeHud({
  palette,
  challenge,
  onHint,
  hintLabel = "Hint",
}: {
  palette: ScenePalette;
  challenge: Challenge;
  /** Show the hint right by the clock, so it's in reach on a phone. Costs the bonus, like the panel's. */
  onHint?: () => void;
  hintLabel?: string;
}) {
  const { phase, total, elapsed, lastWrongAt, hinted, clearedOnce, par, limit } = challenge;
  if (phase !== "running") return null;
  // The penalty stays up long enough to read after each wrong move.
  const flash = lastWrongAt >= 0 && elapsed - lastWrongAt <= 2;
  const bonusLeft = par - total;
  const nearLimit = limit - total <= 30;
  return (
    <div className="pointer-events-none absolute right-2 top-2 z-10 sm:right-3 sm:top-3" data-stage-hud>
      <div
        className="rounded-xl border px-3 py-2 text-right backdrop-blur-md"
        style={{ borderColor: palette.line, background: "rgba(0,0,0,0.6)", color: palette.text }}
        role="timer"
        aria-live="off"
      >
        <p
          className="flex items-center justify-end gap-1.5 text-2xl font-bold tabular-nums leading-none"
          style={{ color: nearLimit ? palette.danger : palette.signal }}
        >
          <Timer className="h-5 w-5" aria-hidden />
          {clock(total)}
        </p>
        <p className="mt-1 text-xs font-semibold" style={{ color: palette.muted }}>
          {clearedOnce
            ? `Time's up at ${clock(limit)}`
            : hinted
              ? "Hint taken: no bonus"
              : bonusLeft >= 0
                ? `Bonus: ${clock(bonusLeft)} left`
                : `Bonus gone. Time's up at ${clock(limit)}`}
        </p>
        {flash && (
          <p className="mt-1 text-sm font-bold" style={{ color: palette.danger }}>
            Wrong move: +{WRONG_COST}s
          </p>
        )}
      </div>
      {onHint && (
        <button
          type="button"
          onClick={() => {
            challenge.hint();
            onHint();
          }}
          className="pointer-events-auto mt-1.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md [@media(pointer:coarse)]:min-h-11"
          style={{ borderColor: palette.line, background: "rgba(0,0,0,0.6)", color: palette.text }}
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden />
          {hinted ? hintLabel : `${hintLabel} (no bonus)`}
        </button>
      )}
    </div>
  );
}

/**
 * The side panel around a challenge: the rules and Start before a round, the
 * lab's own running panel during it (pass it as `running`), and the result
 * after it, with a fresh round one tap away.
 */
export function ChallengePanel({
  palette,
  challenge,
  title,
  rules,
  running,
  wonBody,
  failedBody,
  hintLabel = "Get a hint",
  onHint,
}: {
  palette: ScenePalette;
  challenge: Challenge;
  /** "Put the laptop back together" */
  title: string;
  /** What the round asks, in one or two short sentences. The shared rules follow it. */
  rules: React.ReactNode;
  /** The lab's panel while the round runs (what's left to do, the lab's own notes). */
  running: React.ReactNode;
  /** One or two sentences on what the learner just did. */
  wonBody: React.ReactNode;
  /** What went wrong, and the idea to try next round. */
  failedBody?: React.ReactNode;
  hintLabel?: string;
  /** Show the lab's hint. Leave out when the lab has no hint. */
  onHint?: () => void;
}) {
  const c = challenge;
  if (c.phase === "ready") {
    return (
      <PanelText palette={palette} title={title}>
        {rules}
        <p>
          The clock starts when you do. A wrong move adds {WRONG_COST} seconds. A hint is always there, but it costs the
          speed bonus. Run past {clock(c.limit)} and the round is over.
        </p>
        {!c.clearedOnce && <p>Finish in under {clock(c.par)} for the bonus. It counts on your first clear only.</p>}
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={c.start}>
            <Play className="h-4 w-4" aria-hidden />
            Start the clock
          </SceneButton>
        </div>
      </PanelText>
    );
  }
  if (c.phase === "running") {
    return (
      <div className="space-y-3">
        {running}
        {c.mistakes > 0 && (
          <p className="text-sm" style={{ color: palette.danger }}>
            {c.mistakes} wrong move{c.mistakes === 1 ? "" : "s"}: +{c.penalty} seconds.
          </p>
        )}
        {onHint && (
          <SceneButton
            palette={palette}
            onClick={() => {
              c.hint();
              onHint();
            }}
          >
            <Lightbulb className="h-4 w-4" aria-hidden />
            {c.hinted ? hintLabel : `${hintLabel} (no bonus)`}
          </SceneButton>
        )}
      </div>
    );
  }
  if (c.phase === "won") {
    return (
      <PanelText palette={palette} title={`Cleared in ${clock(c.total)}`}>
        {wonBody}
        {c.penalty > 0 && <p>That includes {c.penalty} seconds for wrong moves.</p>}
        {c.hinted && <p>You took a hint, so this clear has no speed bonus.</p>}
        <div className="pt-1">
          <SceneButton palette={palette} onClick={c.start}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            New round
          </SceneButton>
        </div>
      </PanelText>
    );
  }
  return (
    <PanelText palette={palette} title="Time's up">
      {failedBody ?? <p>The clock ran out this time. Every round is a new puzzle, so have another go.</p>}
      <div className="pt-1">
        <SceneButton palette={palette} tone="primary" onClick={c.start}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Try a new round
        </SceneButton>
      </div>
    </PanelText>
  );
}
