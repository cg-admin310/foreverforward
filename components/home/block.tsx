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
 * - The picture stays clean: the five places are tabs under it, joined to one
 *   panel. Explore and Tech help list things you can find on the block; picking
 *   one marks it on the picture and pushes the view in on it.
 * - Phones see a 4:5 window onto the wide painting and swipe sideways;
 *   picking a place slides to it.
 * - Reduced motion: no fades, no push-in, no pulsing.
 */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { BlockLife, type ScreenEvent } from "./block-life";
import { BLOCK, type BlockPlace } from "@/lib/data/block";
import { BLOCK_FACTS, BLOCK_ITEMS } from "@/lib/data/block-items";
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
  const [itemId, setItemId] = useState<string | null>(null);
  const place = BLOCK.find((p) => p.id === active) ?? null;
  const items = BLOCK_ITEMS.filter((i) => i.tab === active);
  const item = items.find((i) => i.id === itemId) ?? null;
  const uid = useId();
  const tabId = (id: string) => `${uid}-tab-${id}`;
  const panelId = `${uid}-panel`;
  const scroller = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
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

  const choose = (id: BlockPlace["id"]) => {
    setActive(id);
    setItemId(null);
  };

  // Where the view pushes in: the chosen item, or the chosen place when it has no items.
  const focus = item ? item.at : place && items.length === 0 ? place.spot : null;

  // Phones: slide the focus (or the place) into view.
  const slideTo = focus?.x ?? place?.spot.x ?? null;
  useEffect(() => {
    const el = scroller.current;
    if (!el || slideTo === null || el.scrollWidth <= el.clientWidth + 1) return;
    el.scrollTo({ left: slideTo * el.scrollWidth - el.clientWidth / 2, behavior: reduced ? "auto" : "smooth" });
  }, [slideTo, reduced]);

  // Phones: the tab row scrolls sideways; keep the chosen tab in view.
  useEffect(() => {
    const i = BLOCK.findIndex((p) => p.id === active);
    const tab = tabRefs.current[i];
    const row = tab?.parentElement;
    if (!tab || !row || row.scrollWidth <= row.clientWidth + 1) return;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
  }, [active, reduced]);

  // Phones: start on the middle of the block.
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth + 1) el.scrollLeft = (el.scrollWidth - el.clientWidth) * 0.45;
  }, []);

  const zoom = focus && !reduced ? ZOOM : 1;
  const dark = phase === "night" || phase === "dusk";
  const fading = phase !== shown;

  const onTabKey = (e: KeyboardEvent, i: number) => {
    const n = BLOCK.length;
    const to = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(BLOCK[to].id);
    tabRefs.current[to]?.focus();
  };

  return (
    <div>
      {/* Stage: a 4:5 window on phones you swipe across; the whole painting from sm up */}
      <div className="relative">
        <div
          ref={scroller}
          // Scrolls sideways on phones, so it takes keyboard focus (arrow keys) there
          tabIndex={0}
          role="region"
          aria-label="The neighborhood. Scroll sideways to see the whole block."
          className="relative aspect-[4/5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC85C]/70 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-3xl border border-[#1B2D5C] bg-[#0A1533] ff-dark [scrollbar-width:none] sm:aspect-auto sm:overflow-hidden"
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
                  transformOrigin: focus ? `${focus.x * 100}% ${focus.y * 100}%` : "50% 60%",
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

              {/* Spotlight on the focus */}
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
                  focus ? "opacity-100" : "opacity-0",
                )}
                style={{
                  background: focus
                    ? `radial-gradient(ellipse ${item ? "9% 20%" : "15% 32%"} at ${focus.x * 100}% ${focus.y * 100}%, transparent 0%, transparent 55%, rgba(7,15,38,${dark ? 0.62 : 0.52}) 100%)`
                    : undefined,
                }}
              />

              {mounted && <BlockLife phase={phase} active={active} item={itemId} paused={userPaused || !onScreen} />}

              {/* Explore and Tech help: markers on the things you can find on the block */}
              {items.map((it) => {
                const on = it.id === itemId;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setItemId(on ? null : it.id)}
                    aria-pressed={on}
                    aria-label={`Show ${it.name} on the block`}
                    className="group absolute z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
                    style={{ left: `${it.at.x * 100}%`, top: `${it.at.y * 100}%`, scale: "var(--iz)" }}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "relative block rounded-full border-2 border-[#0F1E45] shadow-[0_0_0_3px_rgba(255,200,92,0.55)] transition-all",
                        on ? "h-5 w-5 bg-[#FFC85C]" : "h-3.5 w-3.5 bg-[#FFC85C]/90 group-hover:h-4.5 group-hover:w-4.5",
                      )}
                    >
                      <span className="absolute inset-0 rounded-full bg-[#FFC85C] motion-safe:animate-ping" />
                    </span>
                    {on && (
                      <span
                        aria-hidden
                        className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0F1E45]/90 ff-dark px-3 py-1 text-xs font-semibold text-[#F5F7FC] ring-1 ring-[#FFC85C]/70 backdrop-blur-sm"
                      >
                        {it.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {mounted && !reduced && (
          <button
            type="button"
            aria-pressed={userPaused}
            onClick={() => setUserPaused((v) => !v)}
            className="absolute bottom-3 right-3 z-20 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0F1E45]/80 ff-dark px-3 text-xs font-semibold text-[#F5F7FC] ring-1 ring-[#F5F7FC]/25 backdrop-blur-sm hover:ring-[#F5F7FC]/60"
          >
            {userPaused ? <Play className="h-3.5 w-3.5" aria-hidden /> : <Pause className="h-3.5 w-3.5" aria-hidden />}
            {userPaused ? "Play motion" : "Pause motion"}
          </button>
        )}
      </div>

      {/* Under the picture: five tabs joined to one panel */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-[#1B2D5C] bg-[#0A1533] ff-dark">
        <div
          role="tablist"
          aria-label="Five places on the block"
          className="flex overflow-x-auto border-b border-[#1B2D5C] [scrollbar-width:none] sm:grid sm:grid-cols-5"
        >
          {BLOCK.map((p, i) => {
            const on = active === p.id;
            return (
              <button
                key={p.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={tabId(p.id)}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={panelId}
                tabIndex={on || (!active && i === 0) ? 0 : -1}
                onClick={() => choose(p.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={cn(
                  "relative flex min-h-14 shrink-0 items-center justify-center gap-2.5 px-4 text-sm font-semibold transition-colors sm:px-2 sm:text-base",
                  i > 0 && "border-l border-[#1B2D5C]",
                  on ? "bg-[#13244F] text-[#F5F7FC]" : "text-[#B8C2DC] hover:bg-[#0F1E45] hover:text-[#F5F7FC]",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid h-7 w-7 place-items-center rounded-full text-xs font-bold tabular-nums transition-colors",
                    on ? "bg-[#FFC85C] text-[#0F1E45]" : "bg-[#1B2D5C] ff-dark text-[#FFC85C]",
                  )}
                >
                  {p.n}
                </span>
                {p.label}
                <span aria-hidden className={cn("absolute inset-x-0 bottom-0 h-[3px] transition-colors", on ? "bg-[#FFC85C]" : "bg-transparent")} />
              </button>
            );
          })}
        </div>

        <div id={panelId} role="tabpanel" aria-labelledby={place ? tabId(place.id) : undefined} aria-label={place ? undefined : "About the block"} className="p-5 sm:p-8">
          {place ? (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
              <div>
                <h3 className="text-2xl font-extrabold leading-tight tracking-tight text-[#F5F7FC] sm:text-3xl">{place.name}</h3>
                <p className="mt-2 font-semibold text-[#FFC85C]">{place.who}</p>
                <p className="mt-3 max-w-xl leading-relaxed text-[#B8C2DC]">{place.line}</p>
                {place.id === "gather" && next && (
                  <p className="mt-3 text-sm text-[#B8C2DC]">
                    Next up: <span className="font-semibold text-[#F5F7FC]">{next.title}</span>, {next.when}.
                  </p>
                )}
                <ul className="mt-6 flex flex-wrap gap-3">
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

              {items.length > 0 ? (
                <div>
                  <h4 className="font-semibold text-[#F5F7FC]">{active === "help" ? "Tech we help with" : "Tech to see and try"}</h4>
                  <p className="mt-0.5 text-sm text-[#B8C2DC]">Pick one to find it on the block.</p>
                  <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {items.map((it) => {
                      const on = it.id === itemId;
                      return (
                        <li key={it.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => setItemId(on ? null : it.id)}
                            className={cn(
                              "flex h-full w-full flex-col items-center gap-2 rounded-2xl border px-2 pb-3 pt-3 text-center text-sm font-semibold transition-colors",
                              on
                                ? "border-[#FFC85C] bg-[#13244F] text-[#F5F7FC]"
                                : "border-[#1B2D5C] bg-[#0F1E45] ff-dark text-[#D6DCEC] hover:border-[#33447A] hover:text-[#F5F7FC]",
                            )}
                          >
                            <span className="grid h-16 w-full place-items-center rounded-xl bg-[#E4E9F4]">
                              {/* eslint-disable-next-line @next/next/no-img-element -- small pre-sized drawing */}
                              <img src={it.thumb} alt="" loading="lazy" decoding="async" className="max-h-12 max-w-[80%] object-contain" />
                            </span>
                            {it.name}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <p aria-live="polite" className="mt-4 min-h-[3rem] text-sm leading-relaxed text-[#B8C2DC]">
                    {item ? (
                      <>
                        <span className="font-semibold text-[#F5F7FC]">{item.name}.</span> {item.line}
                      </>
                    ) : null}
                  </p>
                </div>
              ) : (
                <dl className="grid gap-px overflow-hidden rounded-2xl border border-[#1B2D5C] bg-[#1B2D5C] ff-dark sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  {BLOCK_FACTS[place.id as keyof typeof BLOCK_FACTS].map((f) => (
                    <div key={f.k} className="bg-[#0F1E45] ff-dark px-5 py-4">
                      <dt className="text-xs font-semibold text-[#B8C2DC]">{f.k}</dt>
                      <dd className="mt-1 font-semibold leading-snug text-[#F5F7FC]">{f.v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <p className="text-xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-2xl">Five places on the block, five things we do.</p>
              <p className="text-[#B8C2DC]">Pick a place above to see who it&apos;s for and what you&apos;ll find there.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
