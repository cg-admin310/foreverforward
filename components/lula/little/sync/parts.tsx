"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// Ten computer parts float around the page. Tap one to keep it and hear what it
// does. Find all ten and they put themselves together at the bottom of the page.
// There's no timer and nothing to lose.

import Link from "next/link";
import { cn } from "@/lib/utils";
import { PC_PARTS } from "@/lib/lula/little/full-sync";
import { say } from "@/lib/lula/little/say";
import { callSolo, sync, useSync } from "@/lib/lula/little/sync-state";
import { sfx } from "@/lib/lula/sound";

const ALL = PC_PARTS.length;
const pic = (id: string) => `/images/lula/parts/${id}.webp`;
const goBuild = () => document.getElementById("city")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

export function PartSpot({ n, className }: { n: number; className: string }) {
  const { found } = useSync();
  const part = PC_PARTS[n];
  if (found.includes(n)) return null;
  return (
    <button
      type="button"
      className={`pc-spot ${className}`}
      style={{ "--d": `${n * -0.7}s` } as React.CSSProperties}
      aria-label={`A computer part: ${part.name}. Tap to keep it`}
      onClick={() => {
        const next = [...found, n];
        sync.set({ found: next });
        callSolo();
        if (next.length === ALL) {
          finishSyncTask("parts","Hunt");
          sfx.win();
          say("That's all ten parts! Watch this.");
          setTimeout(() => {
            // With no 3D there is nothing to watch come together, so it just shows up done.
            if (!sync.get().live) sync.set({ built: true });
            goBuild();
          }, 900);
        } else {
          sfx.right();
          say(`You found ${part.name}! ${part.does}`);
        }
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pic(part.id)} alt="" />
    </button>
  );
}

export function PartTray() {
  const { found, built } = useSync();
  if (!found.length || built) return null;
  const last = PC_PARTS[found[found.length - 1]];
  const full = found.length === ALL;
  return (
    <a href="#city" className={cn("pc-tray", full && "max-sm:!hidden")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={last.id} src={pic(last.id)} alt="" />
      <span aria-live="polite">
        <strong>{full ? "All 10 parts! Watch them come together" : `You found ${last.name}!`}</strong>
        {!full && <span className="block">{last.does}</span>}
        <span className="pc-dots" role="img" aria-label={`${found.length} of ${ALL} parts`}>
          {PC_PARTS.map((p, i) => (
            <i key={p.id} data-on={i < found.length} />
          ))}
        </span>
      </span>
    </a>
  );
}

export function BuildWords() {
  const { found, built, show } = useSync();
  const n = found.length;
  const left = ALL - n;
  // On a phone the words get small once it starts, so the computer has room under them.
  const small = !left;
  return (
    <>
      <h2 id="city-title" className={cn("sm:text-7xl", small ? "text-3xl" : "text-5xl")}>
        {built ? "You built a computer!" : "Build a computer"}
      </h2>
      <p className={cn("mx-auto max-w-3xl leading-snug sm:mt-3 sm:text-2xl", small ? "mt-1.5 text-base" : "mt-3 text-xl")} aria-live="polite">
        {built
          ? "Ten parts, all working together, and now it's online with the whole city. People who do this for a job are called computer technicians."
          : n === 0
            ? "Ten computer parts are floating around this page. Find them all and they'll put themselves together!"
            : left
              ? `You have ${n}. ${left === 1 ? "One part is" : `${left} parts are`} still floating around up there.`
              : "Here they come!"}
      </p>
      <div className={cn("flex flex-wrap items-center justify-center sm:mt-5 sm:gap-4", small ? "mt-3 gap-2" : "mt-5 gap-4")}>
        {built && (
          <button type="button" className="little-btn little-btn-gold" onClick={() => sync.set({ built: false, show: show + 1 })}>
            Watch it again
          </button>
        )}
        <Link href="/lula/little" className={cn("little-btn little-btn-plain", small && "max-sm:hidden")}>
          Back to Littles
        </Link>
        {n > 0 && (
          <button type="button" className="min-h-11 px-2 font-bold sm:text-lg underline underline-offset-4" onClick={() => (sync.set({ found: [], built: false }), sfx.tick())}>
            Hide the parts
          </button>
        )}
      </div>
    </>
  );
}

/** Where 3D can't run, the parts line up here instead. */
export function PartsFlat() {
  const { found } = useSync();
  return (
    <div className="pc-flat">
      {found.length === ALL ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pic("done")} alt="The finished computer" className="lula-pop mx-auto w-full max-w-2xl rounded-3xl" />
      ) : (
        <ul className="mx-auto grid max-w-2xl grid-cols-5 gap-4">
          {PC_PARTS.map((p, i) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pic(p.id)} alt="" className={cn("mx-auto h-20 w-full object-contain sm:h-28", !found.includes(i) && "opacity-20 grayscale")} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
