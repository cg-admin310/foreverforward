"use client";

// "Draw a hero. Print a hero." The opening moment of a sponsor proposal: a
// starter hero prints itself, layer by layer, in the sponsor's color. One tap
// opens a pad to draw your own; only the open pad takes touch, so the page
// always scrolls. Drawings stay in this browser: nothing is sent or saved.
//
// The 3D view mounts only while it's on screen. With reduced motion it shows
// the finished figure; without WebGL, a flat silhouette.

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Eraser, Pencil, Printer, RotateCcw } from "lucide-react";
import { useSceneSupport } from "@/components/network/scenes/shared";
import { GRID_H, GRID_W, SKETCHES, gridFromStrokes, rasterize, type Grid } from "@/lib/proposals/sketches";
import type { ProposalTwist } from "@/lib/proposals/types";
import { cn } from "@/lib/utils";

const HeroForge3D = dynamic(() => import("./hero-forge-3d"), { ssr: false, loading: () => <Placeholder /> });

/** Filament colors a visitor can load, for the four-color twist. */
const FILAMENTS = ["#F1F1EC", "#F2A93B", "#3E8EDE", "#E0603F", "#8E6CE0", "#1B1C1F", "#F4D35E", "#5BC0BE"];

const PRINT_SECONDS = 7;

function Placeholder() {
  return <div className="h-full w-full animate-pulse rounded-2xl bg-white/[0.03]" aria-hidden />;
}

/** A flat silhouette of the grid, for devices without WebGL. */
function Flat({ grid, colors }: { grid: Grid; colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const s = 6;
    c.width = GRID_W * s;
    c.height = GRID_H * s;
    ctx.clearRect(0, 0, c.width, c.height);
    grid.forEach((row, r) =>
      row.forEach((on, col) => {
        if (!on) return;
        const band = Math.min(colors.length - 1, Math.floor(((GRID_H - 1 - r) / GRID_H) * colors.length));
        ctx.fillStyle = colors[band];
        ctx.fillRect(col * s, r * s, s - 0.5, s - 0.5);
      })
    );
  }, [grid, colors]);
  return <canvas ref={ref} className="mx-auto block h-full max-h-full w-auto" aria-hidden />;
}

export function HeroForge({
  color,
  twist,
  labels,
}: {
  /** The sponsor's color: the default filament. */
  color: string;
  twist: ProposalTwist;
  labels: { title: string; note: string };
}) {
  const support = useSceneSupport();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [sketch, setSketch] = useState(0);
  // The first hero is drawn in the browser (rasterizing needs a canvas). Server and first client
  // render both show the placeholder until the device check is ready, so they match.
  const [grid, setGrid] = useState<Grid | null>(() => (typeof document === "undefined" ? null : rasterize(SKETCHES[0].draw)));
  const [run, setRun] = useState(0);
  const [printing, setPrinting] = useState(true);
  // The pad never opens by itself: on a phone it would catch the scroll.
  const [drawing, setDrawing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [colors, setColors] = useState<string[]>(twist === "colors" ? [color, "#F1F1EC", "#F2A93B", "#3E8EDE"] : [color]);
  const [shelf, setShelf] = useState<{ grid: Grid; colors: string[] }[]>([]);
  const [name, setName] = useState(SKETCHES[0].name);

  // Mount the 3D view only while the box is near the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const print = (g: Grid, label: string) => {
    if (grid && twist === "shelf" && !printing) setShelf((s) => [...s, { grid, colors }].slice(-4));
    setGrid(g);
    setName(label);
    setPrinting(true);
    setRun((n) => n + 1);
  };

  const pickSketch = (i: number) => {
    setSketch(i);
    setDrawing(false);
    setNote(null);
    print(rasterize(SKETCHES[i].draw), SKETCHES[i].name);
  };

  const cycleColor = (slot: number) =>
    setColors((cs) => {
      const next = [...cs];
      const at = FILAMENTS.indexOf(next[slot]);
      next[slot] = FILAMENTS[(at + 1) % FILAMENTS.length];
      return next;
    });

  const status = !grid ? "" : printing ? `Printing the ${name}, layer by layer.` : `The ${name} is printed.`;

  return (
    <div className="grid gap-4">
      <div
        ref={box}
        className="relative aspect-square w-full overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,200,120,0.10),transparent_60%)]"
      >
        {drawing ? (
          <DrawPad
            onPrint={(strokes, w, h) => {
              const g = gridFromStrokes(strokes, w, h);
              if (!g) {
                setNote("Draw a little more. A bigger shape prints best.");
                return;
              }
              setNote(null);
              setDrawing(false);
              print(g, "hero you drew");
            }}
            onCancel={grid ? () => setDrawing(false) : undefined}
          />
        ) : !grid ? (
          <Placeholder />
        ) : !support.ready ? (
          <Placeholder />
        ) : !support.webgl ? (
          <div className="flex h-full items-center justify-center p-6">
            <Flat grid={grid} colors={colors} />
          </div>
        ) : visible ? (
          <HeroForge3D
            label={`${labels.title}: ${status}`}
            grid={grid}
            colors={colors}
            accent={color}
            seconds={PRINT_SECONDS}
            run={run}
            reducedMotion={support.reducedMotion}
            twist={twist}
            shelf={shelf}
            onDone={() => setPrinting(false)}
          />
        ) : (
          <Placeholder />
        )}
        {note && (
          <p className="absolute inset-x-3 bottom-3 rounded-lg bg-[#0A1533]/90 ff-dark px-3 py-2 text-sm text-white" role="status">
            {note}
          </p>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {status}
      </p>

      {/* Controls: starter heroes, draw your own, and (for the four-color twist) the spools */}
      <div className="flex flex-wrap items-center gap-2">
        {SKETCHES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => pickSketch(i)}
            aria-pressed={!drawing && sketch === i && name === s.name}
            className={cn(
              "min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]",
              !drawing && name === s.name ? "border-white bg-white ff-light text-[#0F1E45]" : "border-white/25 text-white hover:border-white/60"
            )}
          >
            {s.name}
          </button>
        ))}
        {!drawing ? (
          <button
            type="button"
            onClick={() => setDrawing(true)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]",
              twist === "drawing"
                ? "bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45]"
                : "border border-[#FFC85C]/60 text-[#FFC85C] hover:border-[#FFC85C]"
            )}
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Draw your own
          </button>
        ) : null}
        {grid && !drawing && !printing && (
          <button
            type="button"
            onClick={() => print(grid, name)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Print again
          </button>
        )}
      </div>

      {twist === "colors" && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-white/75">Load four colors:</span>
          {colors.map((c, i) => (
            <button
              key={i}
              type="button"
              onClick={() => cycleColor(i)}
              aria-label={`Spool ${i + 1}: change its color`}
              className="h-11 w-11 rounded-full border-2 border-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]"
              style={{ background: `radial-gradient(circle at 50% 50%, #1B1C1F 0 18%, ${c} 19% 100%)` }}
            />
          ))}
        </div>
      )}

      <p className="text-sm leading-relaxed text-white/70">{labels.note}</p>
    </div>
  );
}

/** A pad to draw a hero on. Only this element takes touch, and only while it's open. */
function DrawPad({
  onPrint,
  onCancel,
}: {
  onPrint: (strokes: [number, number][][], w: number, h: number) => void;
  onCancel?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<[number, number][][]>([]);
  const down = useRef(false);
  const [empty, setEmpty] = useState(true);

  const redraw = () => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#FFFFFF";
    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = Math.max(10, c.width / 26);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes.current) {
      if (s.length === 1) {
        ctx.beginPath();
        ctx.arc(s[0][0], s[0][1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  };

  // Size the drawing surface to its box, at the screen's pixel density.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const r = c.getBoundingClientRect();
      c.width = Math.round(r.width);
      c.height = Math.round(r.height);
      redraw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  return (
    <div className="flex h-full flex-col">
      <p className="px-4 pt-3 text-sm text-white/75">Draw a hero with your finger or mouse. Fill it in, like a kid would.</p>
      <canvas
        ref={canvas}
        className="m-3 flex-1 cursor-crosshair rounded-xl border border-dashed border-white/25 bg-white/[0.03]"
        style={{ touchAction: "none" }}
        aria-label="Drawing pad"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          strokes.current.push([point(e)]);
          setEmpty(false);
          redraw();
        }}
        onPointerMove={(e) => {
          if (!down.current) return;
          strokes.current[strokes.current.length - 1].push(point(e));
          redraw();
        }}
        onPointerUp={() => {
          down.current = false;
        }}
        onPointerCancel={() => {
          down.current = false;
        }}
      />
      <div className="flex flex-wrap gap-2 px-3 pb-3">
        <button
          type="button"
          disabled={empty}
          onClick={() => {
            const c = canvas.current;
            if (c) onPrint(strokes.current, c.width, c.height);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-5 text-sm font-semibold text-[#0F1E45] disabled:opacity-50"
        >
          <Printer className="h-4 w-4" aria-hidden />
          Print my hero
        </button>
        <button
          type="button"
          disabled={empty}
          onClick={() => {
            strokes.current = [];
            setEmpty(true);
            redraw();
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Eraser className="h-4 w-4" aria-hidden />
          Clear
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="min-h-11 rounded-full px-3 text-sm font-semibold text-white/75 hover:text-white">
            Back
          </button>
        )}
      </div>
    </div>
  );
}
