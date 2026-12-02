"use client";

/**
 * "One idea, four ways": a small working sample of what the lesson engine
 * does. Pick a way and the same idea (what an IP address is) is explained
 * that way. Tabs follow the WAI-ARIA tabs pattern (arrow keys, Home, End).
 */

import { useRef, useState } from "react";

const WAYS = [
  {
    id: "plain",
    tab: "Plain and simple",
    body: (
      <p>
        An IP address is a number that tells the internet which device to send things to. Your phone gets one when it joins
        Wi-Fi, so the video you asked for comes back to your phone.
      </p>
    ),
  },
  {
    id: "story",
    tab: "Tell me a story",
    body: (
      <p>
        Maya taps play on her phone. The router writes her phone&apos;s address on the request before it goes out. When the
        video comes back, the router reads that address and hands the video to Maya&apos;s phone, not her brother&apos;s
        laptop on the couch next to her.
      </p>
    ),
  },
  {
    id: "diagram",
    tab: "Show me",
    body: <Diagram />,
  },
  {
    id: "world",
    tab: "Through sports",
    body: (
      <p>
        It works like a jersey number. When the coach calls 23, only the player wearing 23 runs onto the court. The router is
        the coach, and every device on your Wi-Fi wears its own number.
      </p>
    ),
  },
];

function Diagram() {
  const box = "fill-[#16285A] stroke-[#3A4F86]";
  return (
    <figure>
      <svg viewBox="0 0 520 150" className="h-auto w-full" role="img" aria-labelledby="ip-diagram-title">
        <title id="ip-diagram-title">
          The internet sends a video to the router. The router reads the address 192.168.1.23 and passes it to the phone, not
          the laptop at 192.168.1.40.
        </title>
        <defs>
          <marker id="ip-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#F2A93B" />
          </marker>
        </defs>
        <rect x="6" y="50" width="120" height="50" rx="10" className={box} />
        <text x="66" y="80" textAnchor="middle" className="fill-white text-[15px] font-semibold">
          Internet
        </text>
        <rect x="200" y="50" width="120" height="50" rx="10" className={box} />
        <text x="260" y="80" textAnchor="middle" className="fill-white text-[15px] font-semibold">
          Router
        </text>
        <rect x="394" y="8" width="120" height="56" rx="10" fill="#F2A93B" />
        <text x="454" y="32" textAnchor="middle" className="fill-[#0F1E45] text-[14px] font-bold">
          Maya&apos;s phone
        </text>
        <text x="454" y="51" textAnchor="middle" className="fill-[#0F1E45] text-[12px]">
          192.168.1.23
        </text>
        <rect x="394" y="86" width="120" height="56" rx="10" className={box} />
        <text x="454" y="110" textAnchor="middle" className="fill-[#B8C2DC] text-[14px] font-semibold">
          Laptop
        </text>
        <text x="454" y="129" textAnchor="middle" className="fill-[#B8C2DC] text-[12px]">
          192.168.1.40
        </text>
        <path d="M128 75 H196" stroke="#F2A93B" strokeWidth="3" fill="none" markerEnd="url(#ip-arrow)" />
        <path d="M322 70 C350 60 360 40 390 37" stroke="#F2A93B" strokeWidth="3" fill="none" markerEnd="url(#ip-arrow)" />
        <path d="M322 82 C350 92 360 112 390 114" stroke="#3A4F86" strokeWidth="2" strokeDasharray="5 5" fill="none" />
        <text x="162" y="66" textAnchor="middle" className="fill-[#B8C2DC] text-[11px]">
          video
        </text>
      </svg>
      <figcaption className="mt-3 text-[15px] text-[#B8C2DC]">
        The router reads the address on the video and sends it to the phone, not the laptop.
      </figcaption>
    </figure>
  );
}

export function FourWays() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: React.KeyboardEvent, i: number) {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % WAYS.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + WAYS.length) % WAYS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = WAYS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  const way = WAYS[active];
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0F1E45] ff-dark p-5 text-white ff-dark sm:p-7">
      <p className="text-sm font-semibold text-[#FFC85C]">What is an IP address?</p>
      <div role="tablist" aria-label="Ways to explain it" className="mt-4 flex flex-wrap gap-2">
        {WAYS.map((w, i) => (
          <button
            key={w.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`way-tab-${w.id}`}
            aria-selected={i === active}
            aria-controls={`way-panel-${w.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
              i === active ? "bg-[#F2A93B] text-[#0F1E45]" : "border border-white/20 text-[#D6DCEC] hover:border-white/50 hover:text-white"
            }`}
          >
            {w.tab}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`way-panel-${way.id}`}
        aria-labelledby={`way-tab-${way.id}`}
        tabIndex={0}
        className="mt-6 min-h-[11rem] text-[18px] leading-relaxed text-[#E8ECF6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC85C] sm:text-[19px]"
      >
        {way.body}
      </div>
    </div>
  );
}
