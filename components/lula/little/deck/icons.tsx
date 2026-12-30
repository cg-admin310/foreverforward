// Pictures for the build lab, drawn as one set.

import type { Build } from "@/lib/lula/little/deck/builds";

const s = { fill: "none", stroke: "#101d38", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ART: Record<Build["icon"], React.ReactNode> = {
  hand: <><path {...s} fill="#d9a066" d="M34 104V66l-10-14c-4-7 5-13 10-7l10 13V22c0-8 11-8 11 0v24-32c0-8 11-8 11 0v32-27c0-8 11-8 11 0v31-20c0-8 11-8 11 0v38c0 14-8 20-8 36z" /><path {...s} strokeWidth="3" d="M44 40h11M55 32h11M66 36h11M77 42h11M49 60v44M60 60v44M71 60v44M82 60v44" /></>,
  plane: <><path {...s} fill="#fffdf5" d="M10 62 108 14 78 100 52 74z" /><path {...s} fill="#cfdcff" d="M52 74 108 14 44 66v30z" /><path {...s} strokeWidth="4" strokeDasharray="2 10" d="M8 96c12 8 20 8 30 2" /></>,
  ice: <><path {...s} fill="#fffdf5" d="M20 44h80v58H20z" /><path {...s} fill="#d9a066" d="M12 26h96v18H12z" /><path {...s} fill="#a9e6f2" d="M42 62h36v30H42z" /><path {...s} strokeWidth="4" stroke="#fffdf5" d="M50 70h8" /></>,
  marble: <><path {...s} fill="#d9a066" d="M14 26 78 40v12L14 38zM106 54 42 68v12l64-14zM14 88l70 12v10L14 100z" /><circle {...s} cx="28" cy="16" r="10" fill="#6f9bff" /></>,
  dice: <><path {...s} fill="#fffdf5" d="M16 44 60 20l44 24v44L60 112 16 88z" /><path {...s} d="M16 44l44 24 44-24M60 68v44" /><circle cx="60" cy="44" r="6" fill="#101d38" /><circle cx="32" cy="70" r="5" fill="#101d38" /><circle cx="44" cy="92" r="5" fill="#101d38" /><circle cx="82" cy="80" r="5" fill="#101d38" /></>,
  film: <><path {...s} fill="#fffdf5" d="M12 48h96v56H12z" /><path {...s} fill="#ff7a5c" d="M12 48 104 22l4 14-92 26z" /><path {...s} strokeWidth="4" d="M36 41l8 13M60 34l8 13M84 28l8 13" /><path {...s} fill="#101d38" d="M52 66v26l22-13z" /></>,
};
export const BuildArt = ({ icon, className }: { icon: Build["icon"]; className?: string }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden>{ART[icon]}</svg>
);
