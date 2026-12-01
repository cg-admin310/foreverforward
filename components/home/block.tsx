"use client";

/**
 * The home page's neighborhood: a painted solarpunk South LA block that
 * follows the real time of day in Los Angeles (sunrise, day, golden hour,
 * dusk, night). Five places on the block are the five things Forever Forward
 * does; picking one pushes the view in, lights it up, and shows who it's for
 * with real links.
 *
 * - The painting is one image per time of day (public/images/block/v1). The
 *   server picks a first guess; the browser corrects it to the real LA time
 *   and fades between looks. It happens in the background: no clock, no
 *   controls (`?block=night` or `?block=19:30` forces a look, for testing).
 * - Places are real buttons (keyboard and screen reader), plus a row of the
 *   same buttons under the picture.
 * - Phones see a 4:5 window onto the wide painting and swipe sideways;
 *   picking a place slides to it.
 * - Reduced motion: no fades, no push-in, no pulsing.
 */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { BlockLife, type ScreenEvent } from "./block-life";
import { BLOCK, type BlockPlace } from "@/lib/data/block";
import { PHASES, phaseAt, type Phase } from "@/lib/block/sun";
import plates from "@/lib/data/block-plates.json";
import { cn } from "@/lib/utils";

const ASPECT = plates.width / plates.height;
const ZOOM = 1.45;
type Plates = typeof plates.plates;

/* ------------------------------------------------------------------------ */
/* Time                                                                      */
/* ------------------------------------------------------------------------ */

function subscribeMinute(cb: () => void) {
  const id = window.setInterval(cb, 30_000);
  return () => window.clearInterval(id);
}

const laClock = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Los_Angeles",
});

/** `?block=night` (or dawn, day, golden, dusk) or `?block=19:42` (LA time), for testing. */
function overridePhase(): Phase | null {
  const v = new URLSearchParams(window.location.search).get("block");
  if (!v) return null;
  if ((PHASES as string[]).includes(v)) return v as Phase;
  const m = v.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const want = `${m[1].padStart(2, "0")}:${m[2]}`;
  // That LA wall-clock time today: LA is UTC-8 in winter, UTC-7 in summer.
  const now = new Date();
  for (const offset of [8, 7]) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), Number(m[1]) + offset, Number(m[2])));
    if (laClock.format(d) === want) return phaseAt(d);
  }
  return null;
}

function useLivePhase(serverPhase: Phase): Phase {
  return useSyncExternalStore(
    subscribeMinute,
    () => overridePhase() ?? phaseAt(new Date()),
    () => serverPhase,
  );
}

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

/* ------------------------------------------------------------------------ */
/* The painting                                                              */
/* ------------------------------------------------------------------------ */

const src = (phase: Phase, w: number, ext: "avif" | "webp") => `/images/block/v1/plate-${phase}-${w}.${ext}`;
const srcSet = (phase: Phase, ext: "avif" | "webp") => plates.widths.map((w) => `${src(phase, w, ext)} ${w}w`).join(", ");
// Phones show the painting about 2.9 screen-widths wide (a 4:5 window onto a 21:9 picture).
const SIZES = "(max-width: 639px) 292vw, min(72rem, 100vw)";

const FADE_MS = 1600;

function Plate({ phase, visible, onLoad }: { phase: Phase; visible: boolean; onLoad?: () => void }) {
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(phase, "avif")} sizes={SIZES} />
      <source type="image/webp" srcSet={srcSet(phase, "webp")} sizes={SIZES} />
      <img
        src={src(phase, 1600, "webp")}
        alt=""
        aria-hidden
        width={plates.width}
        height={plates.height}
        decoding="async"
        fetchPriority="high"
        onLoad={onLoad}
        style={{ transitionDuration: `${FADE_MS}ms` }}
        className={cn(
          "absolute inset-0 h-full w-full object-cover transition-opacity ease-out motion-reduce:transition-none",
          visible ? "opacity-100" : "opacity-0",
        )}
      />
    </picture>
  );
}

/* ------------------------------------------------------------------------ */
/* The block                                                                 */
/* ------------------------------------------------------------------------ */

const noop = () => () => {};
/** True once running in the browser (the street life is client-only). */
function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function NeighborhoodBlock({ serverPhase, next = null }: { serverPhase: Phase; next?: ScreenEvent }) {
  // The look follows the time in LA on its own; nothing to click.
  const phase = useLivePhase(serverPhase);
  const reduced = useReducedMotion();

  // Two layers: the look on screen, and the next one fading in over it once loaded.
  const [shown, setShown] = useState<Phase>(serverPhase);
  const [loaded, setLoaded] = useState<Phase | null>(null);

  const [active, setActive] = useState<BlockPlace["id"] | null>(null);
  const place = BLOCK.find((p) => p.id === active) ?? null;
  const uid = useId();
  const panelId = `${uid}-panel`;
  const scroller = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const [userPaused, setUserPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  // Motion stops while the block is scrolled out of view.
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = (id: BlockPlace["id"]) => setActive((cur) => (cur === id ? null : id));

  // Phones: slide the chosen place into view.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !place || el.scrollWidth <= el.clientWidth + 1) return;
    el.scrollTo({ left: place.spot.x * el.scrollWidth - el.clientWidth / 2, behavior: reduced ? "auto" : "smooth" });
  }, [place, reduced]);

  // Phones: start on the middle of the block.
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth + 1) el.scrollLeft = (el.scrollWidth - el.clientWidth) * 0.45;
  }, []);

  const zoom = place && !reduced ? ZOOM : 1;
  const dark = phase === "night" || phase === "dusk";
  const fading = phase !== shown;
  // Where a point on the painting lands once the view is pushed in (desktop only).
  const inView = (pin: { x: number; y: number }) => {
    if (!place || zoom === 1) return true;
    const sx = place.spot.x + (pin.x - place.spot.x) * zoom;
    const sy = place.spot.y + (pin.y - place.spot.y) * zoom;
    // A label is about 9% wide and sits above its pin.
    return sx > 0.09 && sx < 0.91 && sy > 0.16;
  };

  return (
    <div>
      {/* Stage: a 4:5 window on phones you swipe across; the whole painting from sm up */}
      <div
        ref={scroller}
        className="relative aspect-[4/5] overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-3xl border border-[#1B2D5C] bg-[#0A1533] ff-dark [scrollbar-width:none] sm:aspect-auto sm:overflow-hidden"
      >
        <div
          // overflow-hidden: vehicles waiting off the edge must not make the stage scrollable
          className="relative w-[var(--strip)] overflow-hidden sm:w-full"
          style={
            {
              "--strip": `${125 * ASPECT}%`,
              aspectRatio: `${plates.width} / ${plates.height}`,
              backgroundImage: `url(${plates.plates[shown as keyof Plates].placeholder})`,
              backgroundSize: "cover",
            } as CSSProperties
          }
        >
          <div
            className="absolute inset-0 [--iz:1] [transform:scale(1)] transition-transform duration-[900ms] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none sm:[--iz:calc(1/var(--z))] sm:[transform:scale(var(--z))]"
            style={
              {
                "--z": zoom,
                transformOrigin: place ? `${place.spot.x * 100}% ${place.spot.y * 100}%` : "50% 60%",
              } as CSSProperties
            }
          >
            {/* Keyed by look, so the layer that fades in stays mounted when it becomes the base */}
            {(fading ? [shown, phase] : [shown]).map((ph) =>
              ph === shown ? (
                <Plate key={ph} phase={ph} visible />
              ) : (
                <Plate
                  key={ph}
                  phase={ph}
                  visible={loaded === ph}
                  onLoad={() => {
                    setLoaded(ph);
                    // After the fade, it becomes the base. (A timer, not transitionend:
                    // background tabs can skip the transition entirely.)
                    window.setTimeout(
                      () => {
                        setShown(ph);
                        setLoaded((cur) => (cur === ph ? null : cur));
                      },
                      reduced ? 0 : FADE_MS + 100,
                    );
                  }}
                />
              ),
            )}

            {/* Spotlight on the chosen place */}
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
                place ? "opacity-100" : "opacity-0",
              )}
              style={{
                background: place
                  ? `radial-gradient(ellipse 15% 32% at ${place.spot.x * 100}% ${place.spot.y * 100}%, transparent 0%, transparent 55%, rgba(7,15,38,${dark ? 0.62 : 0.52}) 100%)`
                  : undefined,
              }}
            />
            {place && (
              <div
                aria-hidden
                className="pointer-events-none absolute aspect-square w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen motion-safe:animate-pulse"
                style={{
                  left: `${place.spot.x * 100}%`,
                  top: `${place.spot.y * 100}%`,
                  background: `radial-gradient(circle, rgba(255,200,92,${dark ? 0.45 : 0.42}) 0%, rgba(255,200,92,0) 65%)`,
                }}
              />
            )}

            {mounted && <BlockLife phase={phase} active={active} paused={userPaused || !onScreen} />}

            {/* The places, as real buttons on the painting */}
            <nav aria-label="Explore the block" className="absolute inset-0">
              <ul>
                {BLOCK.map((p) => (
                  <li
                    key={p.id}
                    className={cn(
                      "absolute transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none",
                      // Pushed in on desktop: labels that would sit off the edge step aside (the row below has them all).
                      !inView(p.pin) && "sm:pointer-events-none sm:invisible sm:opacity-0",
                    )}
                    style={{
                      left: `${p.pin.x * 100}%`,
                      top: `${p.pin.y * 100}%`,
                      transform: "translate(-50%, -100%) scale(var(--iz))",
                      transformOrigin: "50% 100%",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(p.id)}
                      aria-expanded={active === p.id}
                      aria-controls={panelId}
                      aria-label={`${p.n}. ${p.name}: ${p.building}`}
                      className={cn(
                        "flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold shadow-[0_8px_24px_rgba(7,15,38,0.45)] backdrop-blur-sm transition-colors",
                        active === p.id
                          ? "border-[#FFC85C] bg-[#FFC85C] text-[#0F1E45]"
                          : "border-[#FFC85C]/70 bg-[#0F1E45]/80 ff-dark text-[#F5F7FC] hover:border-[#FFC85C] hover:bg-[#1B2D5C]",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "grid h-7 w-7 place-items-center rounded-full text-xs font-bold tabular-nums",
                          active === p.id ? "bg-[#0F1E45] ff-dark text-[#FFC85C]" : "bg-[#F2A93B] text-[#0F1E45]",
                        )}
                      >
                        {p.n}
                      </span>
                      <span aria-hidden>{p.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>

      {/* The same places as a row, always visible, and the motion control */}
      <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
      <nav aria-label="The five places">
        <ul className="flex flex-wrap gap-2">
          {BLOCK.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                aria-expanded={active === p.id}
                aria-controls={panelId}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold",
                  active === p.id
                    ? "border-[#FFC85C] bg-[#FFC85C] text-[#0F1E45]"
                    : "border-[#FFC85C]/60 text-[#F5F7FC] hover:border-[#FFC85C]",
                )}
              >
                <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-[#F2A93B] text-xs font-bold text-[#0F1E45]">
                  {p.n}
                </span>
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {mounted && !reduced && (
        <button
          type="button"
          aria-pressed={userPaused}
          onClick={() => setUserPaused((v) => !v)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#33447A] px-4 text-sm font-semibold text-[#B8C2DC] hover:border-[#B8C2DC] hover:text-[#F5F7FC]"
        >
          {userPaused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
          {userPaused ? "Play motion" : "Pause motion"}
        </button>
      )}
      </div>

      <div id={panelId} aria-live="polite" className="mt-5 min-h-[7.5rem] rounded-2xl border border-[#1B2D5C] bg-[#0A1533] ff-dark p-5 sm:p-6">
        {place ? (
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#FFC85C]">
                {place.n}. {place.name}
              </p>
              <p className="mt-1 text-sm text-[#B8C2DC]">{place.who}</p>
              <p className="mt-2 max-w-2xl leading-relaxed text-[#F5F7FC]">{place.line}</p>
              {place.id === "gather" && next && (
                <p className="mt-2 text-sm text-[#B8C2DC]">
                  On the screen: <span className="font-semibold text-[#F5F7FC]">{next.title}</span>, {next.when}.
                </p>
              )}
            </div>
            <ul className="flex flex-wrap gap-3">
              {place.links.map((l, i) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold",
                      i === 0
                        ? "bg-[#F2A93B] text-[#0F1E45] hover:bg-[#FFC85C]"
                        : "border border-[#B8C2DC]/50 text-[#F5F7FC] hover:border-[#F5F7FC]",
                    )}
                  >
                    {l.label}
                    {i === 0 && <ArrowRight className="h-4 w-4" aria-hidden />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="leading-relaxed text-[#B8C2DC]">
            Five places on the block, five things we do. Pick one to see what happens there and who it&apos;s for.
          </p>
        )}
      </div>
    </div>
  );
}
