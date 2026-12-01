"use client";

/**
 * Everything that moves or lights up on the home page neighborhood, laid over
 * the painting in its own coordinates (fractions of the painting):
 *
 * - Street life: an electric bus that stops in front of the training center,
 *   a small electric car, an electric lowrider, a dad on a cargo bike with his
 *   kids, a sidewalk delivery robot and a drone. CSS animation only, so the
 *   pause button (and going off screen) can stop all of it at once.
 * - The five stories, played when a place is picked: windows light up (from
 *   the night painting's lights, blended over any time of day), the data
 *   center talks to a satellite and sends signals to the homes, lines grow
 *   from the tech help office to its neighbors, and the movie screen plays.
 * - The movie screen plays photos from movie nights (generated now, real ones
 *   as they come in). Never studio posters or film stills.
 *
 * All of it is decoration (aria-hidden): the place buttons and the panel carry
 * the same information for keyboards and screen readers. Reduced motion parks
 * the street and shows each story's end state (see app/globals.css).
 */

import type { CSSProperties } from "react";
import { BLOCK, SCREEN, STORY, type BlockPlace } from "@/lib/data/block";
import { BLOCK_ITEMS } from "@/lib/data/block-items";
import type { Phase } from "@/lib/block/sun";

const W = 2688;
const H = 1152;
const pct = (n: number) => `${n * 100}%`;
const LIGHTS = "/images/block/v1/lights-2688.webp";
const sprite = (id: string) => `/images/block/v1/sprite-${id}.webp`;

type Lane = {
  id: string;
  /** Width as a fraction of the painting; the sprite's aspect sets its height. */
  w: number;
  /** Where its wheels touch, as a fraction of the painting's height. */
  y: number;
  dir: "right" | "left";
  /** Which way the drawing faces; it's mirrored when that isn't the way it drives. */
  faces?: "right" | "left";
  seconds: number;
  delay: number;
  /** Where it sits when motion is reduced (track offset). */
  park: string;
  lights?: boolean;
};

const LANES: Lane[] = [
  // Sidewalk first: it sits behind the road.
  { id: "cargo-bike", w: 0.03, y: 0.862, dir: "right", seconds: 64, delay: -26, park: "44%" },
  { id: "robot", w: 0.013, y: 0.852, dir: "left", seconds: 110, delay: -70, park: "70%" },
  // Near lane, heading right (the bus has the far lane): same speed, half a lap apart, so they never overlap.
  { id: "car", w: 0.052, y: 0.968, dir: "right", seconds: 30, delay: -4, park: "62%", lights: true },
  { id: "lowrider", w: 0.07, y: 0.968, dir: "right", faces: "left", seconds: 30, delay: -19, park: "8%", lights: true },
];

// The bus has the far lane, by the bus shelters, heading left (traffic keeps right),
// and stops at the shelter in front of the training center.
const BUS = { w: 0.13, y: 0.905, seconds: 46, delay: -6, stop: `${(0.3 - 0.065) * 100}%` };

function Vehicle({ lane, dark }: { lane: Lane; dark: boolean }) {
  const left = lane.dir === "left";
  const mirror = (lane.faces ?? "right") !== lane.dir;
  return (
    <div
      className="bl-anim bl-move absolute inset-x-0 h-0"
      style={
        {
          top: pct(lane.y),
          animation: `${left ? "bl-drive-left" : "bl-drive-right"} ${lane.seconds}s linear ${lane.delay}s infinite`,
          "--park": lane.park,
        } as CSSProperties
      }
    >
      <div className="absolute bottom-0 left-0" style={{ width: pct(lane.w) }}>
        {/* contact shadow */}
        <span className="absolute -bottom-[6%] left-[4%] right-[4%] h-[18%] rounded-[50%] bg-black/30 blur-[2px]" />
        {/* eslint-disable-next-line @next/next/no-img-element -- small pre-sized sprite */}
        <img src={sprite(lane.id)} alt="" className="relative block w-full" style={mirror ? { transform: "scaleX(-1)" } : undefined} loading="lazy" decoding="async" />
        {dark && lane.lights && (
          <span
            className="absolute bottom-[18%] h-[40%] w-[70%] rounded-full mix-blend-screen"
            style={{
              [left ? "right" : "left"]: "92%",
              background: "radial-gradient(ellipse at center, rgba(255,226,160,0.75), rgba(255,226,160,0) 70%)",
            }}
          />
        )}
      </div>
    </div>
  );
}

function Bus({ dark, parked }: { dark: boolean; parked: boolean }) {
  return (
    <div
      className="bl-anim bl-move absolute inset-x-0 h-0"
      style={
        {
          top: pct(BUS.y),
          // While Explore is open the bus waits at the stop, so you can find it.
          ...(parked ? { animation: "none", transform: `translateX(${BUS.stop})` } : { animation: `bl-bus ${BUS.seconds}s linear ${BUS.delay}s infinite` }),
          "--stop": BUS.stop,
          "--park": BUS.stop,
        } as unknown as CSSProperties
      }
    >
      <div className="absolute bottom-0 left-0" style={{ width: pct(BUS.w) }}>
        <span className="absolute -bottom-[5%] left-[3%] right-[3%] h-[14%] rounded-[50%] bg-black/30 blur-[2px]" />
        {/* drawn facing right; it drives left */}
        {/* eslint-disable-next-line @next/next/no-img-element -- small pre-sized sprite */}
        <img src={sprite("bus")} alt="" className="relative block w-full" style={{ transform: "scaleX(-1)" }} loading="lazy" decoding="async" />
        {dark && (
          <span
            className="absolute bottom-[14%] right-[94%] h-[30%] w-[40%] rounded-full mix-blend-screen"
            style={{ background: "radial-gradient(ellipse at center, rgba(255,226,160,0.75), rgba(255,226,160,0) 70%)" }}
          />
        )}
      </div>
    </div>
  );
}

// (Custom properties like --park aren't in the CSSProperties type, hence the casts.)
function Drone({ parked }: { parked: boolean }) {
  return (
    <div
      className="bl-anim bl-move absolute inset-x-0 h-0"
      style={
        {
          top: "22%",
          "--park": "46.7%",
          // While Explore is open it hovers over the data center.
          ...(parked ? { animation: "none", transform: "translateX(46.7%)" } : { animation: "bl-fly 38s linear -12s infinite" }),
        } as unknown as CSSProperties
      }
    >
      <div className="bl-anim absolute bottom-0 left-0" style={{ width: pct(0.026), animation: "bl-bob 2.4s ease-in-out infinite" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small pre-sized sprite */}
        <img src={sprite("drone")} alt="" className="block w-full" loading="lazy" decoding="async" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Stories                                                                   */
/* ------------------------------------------------------------------------ */

function Lights({ place }: { place: BlockPlace }) {
  const b = place.lights;
  const steps = place.id === "train" ? "steps(5, end)" : "cubic-bezier(.3,.6,.3,1)";
  const anim =
    place.reveal === "up"
      ? `bl-reveal-up ${place.id === "train" ? 2 : 1.2}s ${steps} 0.2s both`
      : place.reveal === "across"
        ? "bl-reveal-across 1.4s cubic-bezier(.3,.6,.3,1) 0.2s both"
        : "bl-fade-in 1s ease-out 0.2s both";
  return (
    <div
      className="bl-anim bl-story absolute overflow-hidden mix-blend-screen"
      style={{ left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h), animation: anim }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the shared lights layer, positioned to this building */}
      <img
        src={LIGHTS}
        alt=""
        className="absolute max-w-none"
        style={{
          width: pct(1 / b.w),
          height: pct(1 / b.h),
          left: pct(-b.x / b.w),
          top: pct(-b.y / b.h),
          filter: "brightness(1.35) saturate(1.1)",
        }}
      />
    </div>
  );
}

const MARIGOLD = "#FFC85C";


function ExploreStory() {
  const d = STORY.dish, s = STORY.satellite;
  return (
    <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      {/* beam up to the satellite */}
      <path
        d={`M${d.x * W},${d.y * H} L${s.x * W},${s.y * H}`}
        pathLength={1}
        stroke={MARIGOLD}
        strokeWidth={4}
        strokeDasharray="1"
        strokeLinecap="round"
        fill="none"
        className="bl-anim bl-story"
        style={{ animation: "bl-draw 0.9s ease-out 0.2s both", strokeDashoffset: 1 }}
      />
      <g transform={`translate(${s.x * W} ${s.y * H})`}>
        <circle r={40} fill="none" stroke={MARIGOLD} strokeWidth={3} className="bl-anim bl-loop" style={{ transformBox: "fill-box", transformOrigin: "center", animation: "bl-ping 2s ease-out 1.1s infinite" }} />
        <image
          href="/images/block/v1/item-satellite.webp"
          x={-55}
          y={-55}
          width={110}
          height={110}
          className="bl-anim bl-story"
          style={{ animation: "bl-fade-in 0.4s ease-out 1s both" }}
        />
      </g>
    </svg>
  );
}

function LearnCard() {
  const p = BLOCK[0];
  return (
    <div
      className="bl-anim bl-story absolute rounded-[0.6cqw] border border-[#FFC85C]/70 bg-[#0F1E45]/90 ff-dark px-[0.8cqw] py-[0.5cqw] text-[0.95cqw] leading-tight text-[#F5F7FC] shadow-[0_0.4cqw_1.2cqw_rgba(7,15,38,0.45)]"
      style={{ left: pct(p.spot.x), top: pct(0.53), animation: "bl-pop 0.6s cubic-bezier(.2,.8,.3,1.2) 1s both" }}
    >
      <span className="block font-semibold text-[#FFC85C]">Free course</span>
      <span className="block whitespace-nowrap">Tech Ready Youth, lesson 1</span>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* The movie screen                                                          */
/* ------------------------------------------------------------------------ */

export type ScreenEvent = { title: string; when: string } | null;

/** Photos from movie nights (scripts/block/crops.ts). Real event photos replace these as they come in. */
const SLIDES = [1, 2, 3, 4, 5].map((n) => `/images/block/v1/screen-${n}.webp`);
const SLIDE_SECONDS = 9;

function MovieScreen({ dark, on }: { dark: boolean; on: boolean }) {
  const total = SLIDES.length * SLIDE_SECONDS;
  // A projected picture: washed out a little in daylight, glowing after dark.
  const lit = dark || on;
  return (
    <div
      className="absolute overflow-hidden"
      style={{
        // Just inside the painted screen's white area, so its frame still shows.
        left: pct(SCREEN.x + SCREEN.w * 0.035),
        top: pct(SCREEN.y + SCREEN.h * 0.05),
        width: pct(SCREEN.w * 0.93),
        height: pct(SCREEN.h * 0.9),
        boxShadow: lit ? "0 0 1.4cqw 0.3cqw rgba(255,214,150,0.35)" : "inset 0 0 0.6cqw rgba(0,0,0,0.25)",
      }}
    >
      {SLIDES.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized slide
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="bl-anim bl-slide absolute inset-0 h-full w-full object-cover"
          style={{
            // Each slide is up for its share of the loop, then cross-fades out.
            animation: `bl-slide ${total}s linear ${i * SLIDE_SECONDS - total}s infinite`,
            opacity: i === 0 ? 1 : 0,
            filter: lit ? "saturate(1.05)" : "saturate(0.8) contrast(0.85) brightness(1.08)",
          }}
        />
      ))}
      {/* soft edge, like light on fabric */}
      <span className="absolute inset-0" style={{ boxShadow: "inset 0 0 0.8cqw rgba(15,30,69,0.35)" }} />
    </div>
  );
}

/* ------------------------------------------------------------------------ */

export function BlockLife({
  phase,
  active,
  item,
  paused,
}: {
  phase: Phase;
  active: BlockPlace["id"] | null;
  /** The Explore or Tech help item picked, if any. */
  item: string | null;
  paused: boolean;
}) {
  const dark = phase === "night" || phase === "dusk";
  const place = BLOCK.find((p) => p.id === active) ?? null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 [container-type:inline-size]" data-paused={paused ? "" : undefined}>
      <MovieScreen dark={dark} on={active === "gather"} />

      {/* Stories, replayed each time a place is picked */}
      {place && (
        <div key={place.id} className="absolute inset-0">
          <Lights place={place} />
          {place.id === "learn" && <LearnCard />}
          {place.id === "explore" && <ExploreStory />}
        </div>
      )}

      {/* Things on the block the painting doesn't already have (Explore and Tech help items) */}
      {BLOCK_ITEMS.filter((it) => it.sprite).map((it) => (
        // eslint-disable-next-line @next/next/no-img-element -- small pre-sized drawing
        <img
          key={it.id}
          src={it.thumb}
          alt=""
          loading="lazy"
          decoding="async"
          className={it.id === item ? "absolute drop-shadow-[0_0_0.4cqw_rgba(255,200,92,0.9)]" : "absolute"}
          style={{ left: pct(it.sprite!.x), bottom: pct(1 - it.sprite!.bottom), width: pct(it.sprite!.w) }}
        />
      ))}

      {/* Street life */}
      <Drone parked={active === "explore"} />
      {/* back to front: sidewalk, the bus in the far lane, then the near lane */}
      {LANES.filter((l) => l.y < BUS.y).map((l) => (
        <Vehicle key={l.id} lane={l} dark={dark} />
      ))}
      <Bus dark={dark} parked={active === "explore"} />
      {LANES.filter((l) => l.y >= BUS.y).map((l) => (
        <Vehicle key={l.id} lane={l} dark={dark} />
      ))}
    </div>
  );
}
