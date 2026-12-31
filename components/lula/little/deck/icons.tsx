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
  rocket: <><path {...s} fill="#fffdf5" d="M40 78 88 20c4-5 12-8 18-7 0 7-3 14-8 18L52 90z" /><path {...s} fill="#6f9bff" d="M40 78 26 72l16-18 8 8zM52 90l5 15 17-16-9-10z" /><path {...s} strokeWidth="4" strokeDasharray="2 10" d="M34 92 10 112" /></>,
  tower: <><path {...s} fill="#d9a066" d="M10 98h100v12H10z" /><path {...s} d="M34 98V26h48v72M34 50h48M34 74h48M34 98l48-24M82 74 34 50M34 50l48-24" /><path {...s} fill="#ff5a3c" d="M40 10h36v14H40z" /><path {...s} strokeWidth="4" d="M14 78c-6-6-6-12 0-18M102 78c6-6 6-12 0-18" /></>,
  lanes: <><path {...s} fill="#fffdf5" d="M10 16h100v88H10z" /><path {...s} strokeWidth="4" d="M10 38h100M10 60h100M10 82h100M96 16v88" /><circle {...s} cx="34" cy="27" r="6" fill="#ff5a3c" /><circle {...s} cx="78" cy="49" r="6" fill="#ffc542" /><circle {...s} cx="52" cy="71" r="6" fill="#6f9bff" /><circle {...s} cx="26" cy="93" r="6" fill="#4fd8c4" /></>,
  map: <><path {...s} fill="#fffdf5" d="M10 28 42 16l36 12 32-12v76l-32 12-36-12-32 12z" /><path {...s} strokeWidth="3" d="M42 16v76M78 28v76" /><path {...s} strokeDasharray="1 11" d="M24 78c10-20 20-6 30-20s14-10 24-6" /><path {...s} stroke="#ff5a3c" strokeWidth="7" d="m84 46 14 14M98 46 84 60" /></>,
  jar: <><path {...s} fill="#fffdf5" d="M28 32h64c8 6 10 12 10 20v44c0 8-4 12-12 12H30c-8 0-12-4-12-12V52c0-8 2-14 10-20z" /><path fill="#8fb7ff" d="M21 54h78v42c0 6-3 9-9 9H30c-6 0-9-3-9-9z" /><path {...s} fill="#ff8fc0" d="M28 12h64v18H28z" /><path stroke="#ffc542" strokeWidth="7" strokeLinecap="round" d="M34 96h.1M48 98h.1M62 95h.1M76 98h.1M88 94h.1M44 82h.1M70 84h.1M56 70h.1M82 72h.1M36 66h.1" /></>,
  zine: <><path {...s} fill="#6f9bff" d="M60 30C44 18 26 18 12 22v72c14-4 32-4 48 8 16-12 34-12 48-8V22c-14-4-32-4-48 8z" /><path {...s} fill="#fffdf5" d="M60 30C46 20 32 19 20 22v62c14-2 28 2 40 10 12-8 26-12 40-10V22c-12-3-26-2-40 8z" /><path {...s} strokeWidth="4" d="M60 30v64M30 38c7-1 14 0 20 3M30 54c7-1 14 0 20 3" /><circle {...s} strokeWidth="4" cx="80" cy="46" r="9" fill="#ffc542" /><path {...s} strokeWidth="4" d="M68 72c5-10 19-12 24-4" /></>,
};
export const BuildArt = ({ icon, className }: { icon: Build["icon"]; className?: string }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden>{ART[icon]}</svg>
);
