"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Undo2 } from "lucide-react";
import { linkOf, MAIL, makeMap, minutes, readMinutes, timeOf, type MailLevel, type MailMap } from "@/lib/lula/little/deck/mail";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameFrame, Oops, useLevel, Won, type Level } from "./frame";

export function SkyMail() {
  const l = useLevel("sky-mail");
  return (
    <GameFrame l={l} names={MAIL.map((m) => m.name)}>
      <Trip l={l} v={MAIL[l.at]} />
    </GameFrame>
  );
}

function Trip({ l, v }: { l: Level; v: MailLevel }) {
  // The map is random, so it's made in the browser and not on the server.
  const [m, setM] = useState<(MailMap & { shut: MailMap["links"] }) | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setM(makeMap(v, Math.random)), 0);
    return () => clearTimeout(t);
  }, [v]);
  const [path, setPath] = useState([0]);
  const [typed, setTyped] = useState("");
  const [fly, setFly] = useState<number | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [legs, setLegs] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!m) return <div className="aspect-[4/3] max-w-3xl rounded-3xl bg-[#0a1230]" />;
  const at = path[path.length - 1];
  const there = at === m.to;
  const total = timeOf(m, path);
  const parts = path.slice(1).map((p, i) => minutes(m.links[linkOf(m, path[i], p)].t, v.kind));
  const used = (a: number, b: number) => path.some((p, i) => i > 0 && ((path[i - 1] === a && p === b) || (path[i - 1] === b && p === a)));
  const fresh = () => {
    setM(makeMap(v, Math.random));
    setPath([0]);
    setTyped("");
    setSaid(null);
    setLegs(false);
    setFly(null);
  };
  function hop(i: number) {
    if (!m || fly !== null || l.won) return;
    setSaid(null);
    setLegs(false);
    if (path.length > 1 && path[path.length - 2] === i) return setPath(path.slice(0, -1));
    if (there) return setSaid("You're already there. Tap Undo to change your route.");
    if (linkOf(m, at, i) < 0) return i !== at && setSaid(m.shut.some((s) => (s.a === at && s.b === i) || (s.b === at && s.a === i)) ? "That path is closed for weather." : "No path goes there from where you are.");
    sfx.tick();
    setPath([...path, i]);
  }
  function send() {
    if (!m) return;
    if (m.via !== undefined && !path.includes(m.via)) return setSaid(`You still have to stop at ${m.pads[m.via].name}.`);
    const n = readMinutes(typed, v.kind);
    if (n === null) return setSaid("Type how many minutes your route takes.");
    if (n !== total) {
      sfx.wrong();
      setLegs(true);
      return setSaid("That's not what I get. Try adding it one hop at a time.");
    }
    setSaid(null);
    let i = 0;
    const tick = () => {
      setFly(i);
      if (++i < path.length) timer.current = setTimeout(tick, 520);
      else
        timer.current = setTimeout(() => {
          setFly(null);
          if (total === m.best) l.win();
          else {
            sfx.wrong();
            setSaid(`Delivered in ${minutes(total, v.kind)} minutes, and your math is right. But there's a faster way. It takes ${minutes(m.best, v.kind)}. Can you find it?`);
          }
        }, 600);
    };
    tick();
  }
  const pod = m.pads[path[fly ?? path.length - 1]];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-3xl ring-2 ring-[#2b3b70]" style={{ background: "linear-gradient(#1b1750, #0a1230 70%)" }}>
        <svg viewBox="0 0 400 300" className="block h-auto w-full" role="group" aria-label="Map of the landing pads">
          {[...Array(26)].map((_, i) => <circle key={i} cx={(i * 97) % 400} cy={(i * 61) % 300} r={i % 3 ? 0.7 : 1.2} fill="#cfd8f5" opacity="0.5" />)}
          {m.shut.map((s, i) => {
            const [a, b] = [m.pads[s.a], m.pads[s.b]];
            return (
              <g key={`s${i}`}>
                <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#ff9d76" strokeWidth="2.5" strokeDasharray="4 7" />
                <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#ff9d76" stroke="#0a1230" strokeWidth="5" paintOrder="stroke">closed</text>
              </g>
            );
          })}
          {m.links.map((k, i) => {
            const [a, b] = [m.pads[k.a], m.pads[k.b]];
            return <path key={i} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={used(k.a, k.b) ? "#ffc542" : "#6076bd"} strokeWidth={used(k.a, k.b) ? 5 : 2.5} strokeLinecap="round" />;
          })}
          {m.links.map((k, i) => {
            const [a, b] = [m.pads[k.a], m.pads[k.b]];
            return (
              <g key={i}>
                <rect x={(a.x + b.x) / 2 - 15} y={(a.y + b.y) / 2 - 9} width="30" height="18" rx="9" fill={used(k.a, k.b) ? "#ffc542" : "#d9e2ff"} />
                <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 + 4.5} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#101d38">{minutes(k.t, v.kind)}</text>
              </g>
            );
          })}
          {m.pads.map((p, i) => {
            const [start, goal, via] = [i === 0, i === m.to, i === m.via];
            const can = !there && linkOf(m, at, i) >= 0;
            return (
              <g key={i} role="button" tabIndex={0} className="cursor-pointer" aria-label={`${p.name}${start ? ", start" : goal ? ", finish" : via ? ", stop here" : ""}${i === at ? ", you are here" : can ? `, ${minutes(m.links[linkOf(m, at, i)].t, v.kind)} minutes away` : ""}`} onClick={() => hop(i)} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), hop(i))}>
                <circle cx={p.x} cy={p.y} r="24" fill="transparent" />
                <circle cx={p.x} cy={p.y} r="13" fill={via ? "#ffc542" : goal ? "#ff7a5c" : start ? "#4fd8c4" : path.includes(i) ? "#ffe9a8" : "#22316a"} stroke={can ? "#fff" : "#8fa3e6"} strokeWidth={can ? 3 : 2} />
                <text x={Math.max(34, Math.min(366, p.x))} y={p.y + 27} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff" stroke="#0a1230" strokeWidth="3.5" paintOrder="stroke">{p.name}</text>
              </g>
            );
          })}
          <g className="mail-pod" style={{ transform: `translate(${pod.x}px, ${pod.y}px)` }} aria-hidden>
            <rect x="-9" y="-7" width="18" height="14" rx="4" fill="#fffdf5" stroke="#101d38" strokeWidth="2" />
            <path d="M-8-5 0 2l8-7" fill="none" stroke="#101d38" strokeWidth="2" />
          </g>
        </svg>
      </div>
      <div>
        <p className="text-lg">{v.tell}</p>
        <p className="mt-2 text-lg">From <strong className="text-[#4fd8c4]">{m.pads[0].name}</strong> to <strong className="text-[#ff9d76]">{m.pads[m.to].name}</strong>{m.via !== undefined && <>, stopping at <strong className="text-[#ffc542]">{m.pads[m.via].name}</strong></>}.</p>
        <p className="mt-4 min-h-14 rounded-2xl bg-[#1a2752] p-4 text-lg font-semibold" aria-live="polite">{legs ? `${parts.join(" + ")} = ?` : path.length > 1 ? path.map((p) => m.pads[p].name).join(", ") : "Tap a pad that's joined to yours."}</p>
        {!l.won && (
          <form method="post" className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => (e.preventDefault(), send())}>
            <label className="text-lg font-semibold">
              My route takes
              <input value={typed} disabled={!there} onChange={(e) => setTyped(e.target.value)} inputMode={v.kind === "whole" ? "numeric" : "text"} autoComplete="off" placeholder={there ? (v.kind === "half" || v.kind === "quarter" ? "like 7 1/2" : "minutes") : "get there first"} className="deck-input mt-1 block w-48" />
            </label>
            <button type="submit" className="deck-btn" disabled={!there || fly !== null}><Send className="h-5 w-5" aria-hidden /> Send it</button>
            <button type="button" className="deck-round mb-1" aria-label="Undo" disabled={path.length < 2 || fly !== null} onClick={() => (setPath(path.slice(0, -1)), setSaid(null), setLegs(false))}><Undo2 className="h-5 w-5" aria-hidden /></button>
          </form>
        )}
        <div className={cn("mt-5")}>
          {l.won ? <Won l={l} title="Fastest way there!" again={{ label: "Same level, new map", go: () => l.go(l.at) }}>{parts.join(" + ")} = {minutes(total, v.kind)} minutes. Nobody can beat that on this map.</Won> : said ? <Oops>{said}</Oops> : null}
          {!l.won && <button type="button" className="mt-3 min-h-11 text-lg font-bold underline underline-offset-4" onClick={fresh}>Give me a different map</button>}
        </div>
      </div>
    </div>
  );
}
