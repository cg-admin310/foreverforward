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
 *   and fades between looks.
 * - Places are real buttons (keyboard and screen reader), plus a row of the
 *   same buttons under the picture.
 * - Phones see a 4:5 window onto the wide painting and swipe sideways;
 *   picking a place slides to it.
 * - Reduced motion: no fades, no push-in, no pulsing.
 */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BLOCK, type BlockPlace } from "@/lib/data/block";
import { PHASES, PHASE_LABEL, laTime, phaseAt, type Phase } from "@/lib/block/sun";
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

function useClock(): string {
  return useSyncExternalStore(
    subscribeMinute,
    () => laTime(new Date()),
    () => "",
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

export function NeighborhoodBlock({ serverPhase }: { serverPhase: Phase }) {
  const live = useLivePhase(serverPhase);
  const clock = useClock();
  const reduced = useReducedMotion();
  const [preview, setPreview] = useState<Phase | null>(null);
  const phase = preview ?? live;

  // Two layers: the look on screen, and the next one fading in over it once loaded.
  const [shown, setShown] = useState<Phase>(serverPhase);
  const [loaded, setLoaded] = useState<Phase | null>(null);

  const [active, setActive] = useState<BlockPlace["id"] | null>(null);
  const place = BLOCK.find((p) => p.id === active) ?? null;
  const uid = useId();
  const panelId = `${uid}-panel`;
  const scroller = useRef<HTMLDivElement>(null);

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

  return (
    <div>
      {/* Stage: a 4:5 window on phones you swipe across; the whole painting from sm up */}
      <div
        ref={scroller}
        className="relative aspect-[4/5] overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-3xl border border-[#1B2D5C] bg-[#0A1533] ff-dark [scrollbar-width:none] sm:aspect-auto sm:overflow-hidden"
      >
        <div
          className="relative w-[var(--strip)] sm:w-full"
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
                  ? `radial-gradient(ellipse 15% 32% at ${place.spot.x * 100}% ${place.spot.y * 100}%, transparent 0%, transparent 55%, rgba(7,15,38,${dark ? 0.6 : 0.42}) 100%)`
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
                  background: `radial-gradient(circle, rgba(255,200,92,${dark ? 0.45 : 0.3}) 0%, rgba(255,200,92,0) 65%)`,
                }}
              />
            )}

            {/* The places, as real buttons on the painting */}
            <nav aria-label="Explore the block" className="absolute inset-0">
              <ul>
                {BLOCK.map((p) => (
                  <li
                    key={p.id}
                    className="absolute transition-transform duration-[900ms] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none"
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

      {/* Time in LA, and a way to see the other times of day */}
      <div className="mt-3 flex flex-col gap-2 text-sm text-[#B8C2DC] lg:flex-row lg:items-center lg:justify-between">
        <p className="min-h-5">
          {clock ? (
            <>
              It&apos;s {clock} in Los Angeles.{" "}
              <span className="text-[#F5F7FC]">
                {preview ? `Showing ${PHASE_LABEL[preview].toLowerCase()}.` : `${PHASE_LABEL[live]} on the block.`}
              </span>
            </>
          ) : null}
        </p>
        <div role="group" aria-label="See the block at another time of day" className="flex flex-wrap gap-1.5">
          {PHASES.map((ph) => (
            <button
              key={ph}
              type="button"
              aria-pressed={phase === ph}
              onClick={() => setPreview(ph === live ? null : ph)}
              className={cn(
                "min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors",
                phase === ph
                  ? "border-[#FFC85C] bg-[#FFC85C]/15 text-[#F5F7FC]"
                  : "border-[#33447A] text-[#B8C2DC] hover:border-[#B8C2DC] hover:text-[#F5F7FC]",
              )}
            >
              {PHASE_LABEL[ph]}
            </button>
          ))}
          {preview && (
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="min-h-9 rounded-full px-3 text-xs font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] underline-offset-4"
            >
              Back to now
            </button>
          )}
        </div>
      </div>

      {/* The same places as a row, always visible */}
      <nav aria-label="The five places" className="mt-4">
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

      <div id={panelId} aria-live="polite" className="mt-5 min-h-[7.5rem] rounded-2xl border border-[#1B2D5C] bg-[#0A1533] ff-dark p-5 sm:p-6">
        {place ? (
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#FFC85C]">
                {place.n}. {place.name}
              </p>
              <p className="mt-1 text-sm text-[#B8C2DC]">{place.who}</p>
              <p className="mt-2 max-w-2xl leading-relaxed text-[#F5F7FC]">{place.line}</p>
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
