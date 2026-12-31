"use client";

// Look at a workbook page, make a new one, see the answers, print it.

import Link from "next/link";
import { CheckWork } from "./check-work";
import { Fragment, useState } from "react";
import { Printer } from "lucide-react";
import { BANDS, sheet, SHEETS, WHO, type Band } from "@/lib/lula/little/activities";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { SheetPaper } from "./sheet-art";

export function Workbook({ id, big }: { id: string; /** Start on 3rd to 5th grade, and go back there. */ big?: boolean }) {
  const s = sheet(id);
  const [band, setBand] = useState<Band>(big && (!s || s.bands.includes("g35")) ? "g35" : (s?.bands[0] ?? "k2"));
  // Page 1 first, so the server and the browser draw the same thing.
  const [seed, setSeed] = useState(1);
  const [peek,setPeek] = useState<string[]>([]);
  const [show, setShow] = useState(false);
  const pages = s ? [s] : SHEETS.filter((x) => x.bands.includes(band));
  const bands = s?.bands ?? (Object.keys(BANDS) as Band[]);
  const fresh = !s?.still;
  return (
    <div className="activity-room">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="print:hidden">
          <Link href={big ? "/lula/little/deck/games#print" : "/lula/little/activities#workbook"} className="little-btn little-btn-plain">
            {big ? "Back to Play and make" : "All activities"}
          </Link>
          <h1 className="mt-6 text-5xl sm:text-6xl">{s ? s.name : "The whole workbook"}</h1>
          <p className="mt-2 text-xl">{s ? `${s.line} ${s.who === "us" ? `This one is ${WHO.us.toLowerCase()}.` : ""}` : `${pages.length} pages, ready to print. Every time you make a new one, the puzzles change.`}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {bands.length > 1 && (
              <div role="group" aria-label="Pick your grade" className="flex gap-1.5 rounded-full bg-[#fffdf5] p-1.5">
                {bands.map((b) => (
                  <button key={b} type="button" aria-pressed={band === b} onClick={() => { setShow(false); setBand(b); }} className={cn("min-h-12 rounded-full px-5 text-lg font-bold", band === b ? "bg-[#101d38] !text-white" : "hover:bg-[#ffe9b8]")}>
                    {BANDS[b]}
                  </button>
                ))}
              </div>
            )}
            {fresh && (
              <button
                type="button"
                className="little-btn little-btn-gold"
                onClick={() => {
                  sfx.tick();
                  setShow(false);
                  setSeed(2 + Math.floor(Math.random() * 997));
                  say("Here's a brand new one!");
                }}
              >
                Make a new one
              </button>
            )}
            <button type="button" className="little-btn" onClick={() => window.print()}>
              <Printer className="mr-2.5 h-6 w-6" aria-hidden /> Print
            </button>
            {(s ? s.answers : true) && (
              <button type="button" aria-pressed={show} className="min-h-12 px-2 text-lg font-bold underline underline-offset-4" onClick={() => { if (!show) setPeek(v=>[...v,band+seed]); setShow(!show); }}>
                {show ? "Hide the answers" : "Show the answers"}
              </button>
            )}
          </div>
          {fresh && <label className="mt-4 block">Printed page number <input key={seed} className="w-24 rounded-lg border p-2" type="number" min={1} max={998} defaultValue={seed} onBlur={e=>{const n=e.target.valueAsNumber; if(Number.isInteger(n)&&n>=1&&n<=998){setShow(false);setSeed(n)}else e.target.value=String(seed)}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur()}}/></label>}
          {s && !s.answers && s.id !== "trace" ? <p className="mt-4 text-lg">No right or wrong here. No printer? Copy it onto any paper.</p> : <p className="mt-4 text-lg">No printer? Copy it onto any paper.</p>}
        </div>
        <div className="mt-7 grid gap-7 print:mt-0 print:block">
          {pages.map((x) => (
            <Fragment key={x.id+band+(x.still?1:seed)}>
            <SheetPaper sheet={x} seed={seed} band={band} show={show && !!x.answers} />
            <CheckWork sheet={x} seed={x.still?1:seed} band={band} peek={peek.includes(band+seed)}/>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
