"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Check, Construction, DraftingCompass, Gauge, Grid3x3, Lightbulb, ListMusic, Mic, MoonStar, Newspaper, PencilLine, Receipt, Ruler, Speaker, Sunset, Users, Wifi } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { bucket, BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { PROJECT_POINTS, PROJECTS, type Project } from "@/lib/lula/catalog";
import { award, doneOnce, updateLula, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { GrowJar } from "./grow/jar";
import { TestLog } from "./test-log";

const ICON: Record<string, typeof Wifi> = { bridge: Construction, "wifi-map": Wifi, budget: Receipt, "scale-room": Ruler, interview: Mic, review: PencilLine, "teach-it": Users, "week-log": MoonStar, speaker: Speaker, chain: BellRing, sunset: Sunset, quilt: Grid3x3, patent: DraftingCompass, newspaper: Newspaper, "fix-it": Lightbulb, playlist: ListMusic };
const [JAR, ...REST] = PROJECTS;

function useProject(p: Project) {
  const save = useLula();
  const ticked = save.steps[p.id] ?? [];
  return {
    ticked,
    finished: save.done.includes(`p:${p.id}`),
    toggle: (i: number) => updateLula((s) => ({ ...s, steps: { ...s.steps, [p.id]: ticked.includes(i) ? ticked.filter((x) => x !== i) : [...ticked, i] } })),
  };
}

function Steps({ p }: { p: Project }) {
  const { ticked, finished, toggle } = useProject(p);
  return (
    <div>
      <ol className="space-y-2.5">
        {p.steps.map((s, i) => (
          <li key={s}>
            <button type="button" role="checkbox" aria-checked={ticked.includes(i)} disabled={finished} onClick={() => toggle(i)} className="flex min-h-14 w-full items-center gap-4 rounded-xl bg-[var(--panel)] px-4 py-3 text-left text-lg leading-snug hover:bg-[var(--line)]">
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--soft)] font-bold", ticked.includes(i) && "border-transparent bg-[var(--gold)] text-[#0b1230]")}>{ticked.includes(i) ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden /> : i + 1}</span>
              {s}
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-lg">
        <strong>Then tell somebody:</strong> {p.show}
      </p>
      <button
        type="button"
        className="lula-btn mt-5 !min-h-14 text-lg"
        disabled={finished || ticked.length < p.steps.length}
        onClick={() => {
          if (!doneOnce(`p:${p.id}`)) return;
          award(p.bucket, PROJECT_POINTS, { title: p.name, skill: "Project" });
          sfx.win();
        }}
      >
        {finished ? "Done. Your planet grew" : ticked.length < p.steps.length ? `${ticked.length} of ${p.steps.length} steps done` : `I did it, +${PROJECT_POINTS}`}
      </button>
    </div>
  );
}

function Card({ p, open, onToggle }: { p: Project; open: boolean; onToggle: () => void }) {
  const { ticked, finished } = useProject(p);
  const Icon = ICON[p.id] ?? Gauge;
  return (
    <li id={p.id} className={cn("scroll-mt-20", open && "sm:col-span-2 lg:col-span-4")}>
      <button type="button" aria-expanded={open} onClick={onToggle} className={cn("group flex w-full flex-col items-start rounded-2xl p-6 text-left", open ? "bg-[var(--gold)] text-[#0b1230]" : "h-full bg-[var(--panel)] sm:min-h-72 hover:bg-[var(--line)]")}>
        <Icon className={cn("h-14 w-14", !open && "text-[var(--gold)]")} strokeWidth={1.6} aria-hidden />
        <span className={cn("mt-auto pt-4 text-2xl font-bold leading-tight sm:pt-6", open && "text-3xl")}>{p.name}</span>
        <span className="mt-2 text-lg leading-snug">{p.why}</span>
        <span className="mt-3 font-bold">{finished ? "Done" : ticked.length ? `${ticked.length} of ${p.steps.length} steps` : p.time}</span>
      </button>
      {open && (
        <div className="grid gap-8 py-8 lg:grid-cols-[1fr_1.8fr]">
          <div className="space-y-4 text-lg leading-relaxed">
            <p>
              <strong>You need:</strong> {p.need}.
            </p>
            <p>
              Fills {bucket(p.bucket).name}. Pays {PROJECT_POINTS} points.
            </p>
            {p.before && (
              <p className="rounded-2xl bg-[var(--panel)] p-5">
                <strong className="block text-xl text-[var(--gold)]">Somebody did it first</strong> {p.before.text}{" "}
                <a href={p.before.href} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                  {p.before.source}
                </a>
              </p>
            )}
          </div>
          <Steps p={p} />
          {p.test && (
            <section className="rounded-2xl bg-[var(--panel)] p-5 sm:p-8 lg:col-span-2" style={{ ["--c" as string]: "var(--gold)" }} aria-label="Your test results">
              <h3 className="text-3xl font-bold">Write down your numbers</h3>
              <TestLog id={`p-${p.id}`} test={p.test} />
            </section>
          )}
        </div>
      )}
    </li>
  );
}

export function Projects() {
  const [open, setOpen] = useState<string | null>(null);
  const [kind, setKind] = useState<BucketId | null>(null);
  const first = useRef(true);
  useEffect(() => {
    // Links from other pages name a project. Open that one.
    const go = () => {
      const id = location.hash.slice(1);
      if (!REST.some((p) => p.id === id)) return;
      setKind(null);
      setOpen(id);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    if (first.current) go();
    first.current = false;
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  return (
    <>
      <section id={JAR.id} className="paper-room scroll-mt-16 py-14 sm:py-20" aria-labelledby="jar">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16">
            <div>
              <h2 id="jar" className="lula-shout text-5xl sm:text-7xl">{JAR.name}</h2>
              <p className="mt-5 max-w-lg text-xl font-medium leading-relaxed">{JAR.why}</p>
              <p className="mt-5 max-w-lg text-lg leading-relaxed">
                <strong>You need:</strong> {JAR.need}.
              </p>
              <p className="mt-3 text-lg font-bold">
                {JAR.time}. Pays {PROJECT_POINTS} points, and a salad.
              </p>
            </div>
            <GrowJar />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="mb-6 text-3xl font-bold sm:text-4xl">How to grow it</h2>
        <div className="max-w-4xl">
          <Steps p={JAR} />
        </div>
        <h2 className="lula-shout mt-20 text-4xl sm:text-6xl">{REST.length} more, with stuff you already have</h2>
        <div className="mt-6 flex flex-wrap gap-2.5" role="group" aria-label="Show projects about">
          {[null, ...BUCKETS].map((b) => {
            const on = kind === (b?.id ?? null);
            return (
              <button key={b?.id ?? "all"} type="button" aria-pressed={on} onClick={() => (setKind(b?.id ?? null), setOpen(null))} className={cn("min-h-12 rounded-full px-5 text-lg font-bold", on ? "bg-[var(--gold)] text-[#0b1230]" : "bg-[var(--panel)] hover:bg-[var(--line)]")}>
                {b?.name ?? "All of them"}
              </button>
            );
          })}
        </div>
        <ul className="mt-8 grid grid-flow-dense gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {REST.filter((p) => !kind || p.bucket === kind).map((p) => (
            <Card key={p.id} p={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
          ))}
        </ul>
        <Link href="/lula/explore" className="group mt-16 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[var(--gold)] p-7 text-[#0b1230] sm:p-10">
          <span>
            <span className="lula-shout block text-4xl sm:text-5xl">Take it apart</span>
            <span className="mt-2 block text-lg font-medium">Pull a rocket, a drone and an electric car into pieces. No screwdriver.</span>
          </span>
          <span className="lula-btn lula-btn-quiet">Open one up</span>
        </Link>
      </div>
    </>
  );
}
