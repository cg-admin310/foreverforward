"use client";

// The end of a game-mode course (Tech Ready Youth): the finished machine
// powers up part by part and launches, climbs out of the frame and lands
// again, lit up. The finished screen's text and buttons settle in once it has
// gone. "Launch it again" replays it, and "Show someone" makes a card of it
// with no names on it. With reduced motion the machine is simply there, lit
// up, and everything shows at once.

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Download, Rocket, Share2, X } from "lucide-react";
import { MACHINE_PARTS, partGlows, type GameState, type MachinePart } from "@/lib/network/game";
import { SceneBoundary, reportSceneFailure, useSceneSupport } from "@/components/network/scenes/shared";
import { captureStage } from "@/components/network/scenes/capture";
import type { ScenePalette } from "@/components/network/scenes/theme";
import type { LaunchPhase } from "./machine-3d";
import { StageButton } from "./steps";
import { cn } from "@/lib/utils";

const Machine3D = dynamic(() => import("./machine-3d"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-[var(--stage-raised)]" />,
});

const ALL_PARTS = new Set<MachinePart>(MACHINE_PARTS.map((p) => p.id));

/** If the show never says it's done (it stalled, or was scrolled away), the page settles anyway. */
const SETTLE_ANYWAY_MS = 9000;

export function LaunchFinale({
  game,
  palette,
  accent,
  courseTitle,
  chapterCount,
  children,
}: {
  game: GameState;
  palette: ScenePalette;
  accent: string;
  courseTitle: string;
  chapterCount: number;
  /** The rest of the finished screen: it settles in once the machine has launched. */
  children: React.ReactNode;
}) {
  const support = useSceneSupport();
  const stage = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const [settled, setSettled] = useState(false);
  const [landedRun, setLandedRun] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const can3d = support.ready && support.webgl && !failed;
  const flying = can3d && !support.reducedMotion;
  const shown = settled || (support.ready && !flying);
  const landed = !flying || landedRun === run;

  useEffect(() => {
    if (!flying || settled) return;
    const t = window.setTimeout(() => setSettled(true), SETTLE_ANYWAY_MS);
    return () => window.clearTimeout(t);
  }, [flying, settled]);

  const onPhase = useCallback((phase: LaunchPhase, r: number) => {
    if (phase === "gone") setSettled(true);
    if (phase === "landed") setLandedRun(r);
  }, []);

  const cleared = (game.challenges ?? []).filter((c) => c.cleared).length;
  const totalChallenges = (game.challenges ?? []).length;
  const settle = cn(
    "transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none",
    shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
  );

  return (
    <>
      {can3d || !support.ready ? (
        <div
          ref={stage}
          className="relative h-[clamp(320px,52vh,520px)] w-full overflow-hidden rounded-3xl border border-[var(--stage-line)] bg-[var(--stage-bg)]"
        >
          {can3d && (
            <SceneBoundary
              onError={(error) => {
                reportSceneFailure({ scene: "machine" }, "launch failed", error);
                setFailed(true);
                setSettled(true);
              }}
            >
              <Machine3D
                parts={ALL_PARTS}
                glows={partGlows(game)}
                palette={palette}
                accent={accent}
                reducedMotion={support.reducedMotion}
                launch={{ run, onPhase }}
              />
            </SceneBoundary>
          )}
          {/* A caption for the picture, once it's landed */}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3 text-left text-xs font-semibold sm:px-5 sm:pb-4 sm:text-sm",
              "transition-opacity duration-700 motion-reduce:transition-none",
              landed && shown ? "opacity-100" : "opacity-0"
            )}
          >
            <span className="rounded-full bg-black/55 px-3 py-1">
              Level {game.level.level}, {game.level.title}
            </span>
            {totalChallenges > 0 && (
              <span className="rounded-full bg-black/55 px-3 py-1 text-[var(--stage-signal)]">
                {cleared} of {totalChallenges} challenges cleared
              </span>
            )}
          </div>
        </div>
      ) : (
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--stage-signal)] text-[var(--stage-bg)]">
          <Check className="h-8 w-8" strokeWidth={3} aria-hidden />
        </span>
      )}

      <div inert={!shown} className={settle}>
        <ShowSomeone
          palette={palette}
          ready={landed}
          replay={flying ? () => setRun((r) => r + 1) : null}
          make={() => ({
            title: courseTitle,
            headline: "Launched",
            detail:
              `Finished ${courseTitle}: ${chapterCount} chapters` +
              (cleared ? `, ${cleared} ${cleared === 1 ? "challenge" : "challenges"} cleared` : "") +
              `. Level ${game.level.level}, ${game.level.title}.`,
            snapshot: can3d ? captureStage(stage.current) : null,
          })}
        />
        {children}
      </div>
    </>
  );
}

/** "Launch it again" and "Show someone", under the stage, and the card once it's made. */
function ShowSomeone({
  palette,
  ready,
  replay,
  make,
}: {
  palette: ScenePalette;
  /** The machine is on the pad (not mid-flight), so a picture of it shows it. */
  ready: boolean;
  replay: (() => void) | null;
  /** What goes on the card, read when they ask (so the picture is current). */
  make: () => { title: string; headline: string; detail: string; snapshot: string | null };
}) {
  const [card, setCard] = useState<{ url: string; blob: Blob } | null>(null);
  const [making, setMaking] = useState(false);
  useEffect(() => {
    if (!card) return;
    return () => URL.revokeObjectURL(card.url);
  }, [card]);

  const build = async () => {
    setMaking(true);
    try {
      const { makeShareCard } = await import("@/components/network/scenes/share-card");
      const blob = await makeShareCard({ palette, ...make() });
      setCard({ url: URL.createObjectURL(blob), blob });
    } catch {
      setCard(null);
    } finally {
      setMaking(false);
    }
  };

  const file = card && typeof File !== "undefined" ? new File([card.blob], "forever-forward-machine.png", { type: "image/png" }) : null;
  const canShare =
    !!file && typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  return (
    <div className="mt-4">
      <div className="flex flex-wrap justify-center gap-2">
        {replay && (
          <StageButton variant="quiet" onClick={replay} disabled={!ready}>
            <Rocket className="h-4 w-4" aria-hidden />
            Launch it again
          </StageButton>
        )}
        {!card && (
          <StageButton variant="quiet" onClick={build} disabled={!ready} busy={making}>
            <Share2 className="h-4 w-4" aria-hidden />
            {making ? "Making your card…" : "Show someone"}
          </StageButton>
        )}
      </div>
      {card && (
        <div className="mx-auto mt-4 max-w-sm space-y-2.5 text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.url} alt="Your card: your machine, launched" className="w-full rounded-xl border border-[var(--stage-line)]" />
          <p className="text-xs text-[var(--stage-muted)]">Your card has no name on it, just what you did.</p>
          <div className="flex flex-wrap gap-2">
            {canShare && (
              <StageButton
                onClick={() => {
                  void navigator.share({ files: [file!], title: "What I built at Forever Forward" }).catch(() => {});
                }}
              >
                <Share2 className="h-4 w-4" aria-hidden />
                Share
              </StageButton>
            )}
            <a
              href={card.url}
              download="forever-forward-machine.png"
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-5 py-3 text-[15px] font-semibold",
                canShare
                  ? "border border-[var(--stage-line)] text-[var(--stage-text)]"
                  : "bg-[var(--stage-signal)] text-[var(--stage-bg)]"
              )}
            >
              <Download className="h-4 w-4" aria-hidden />
              Save the image
            </a>
            <StageButton variant="quiet" onClick={() => setCard(null)}>
              <X className="h-4 w-4" aria-hidden />
              Close
            </StageButton>
          </div>
        </div>
      )}
    </div>
  );
}
