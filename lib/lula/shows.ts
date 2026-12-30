// What's on in the four theaters. Everything runs off the clock, so everybody
// in a theater sees the same moment without anything being sent between them.

import type { TheaterId } from "./world";

export interface Show {
  title: string;
  secs: number;
  /** A video to play, or a short this file draws. */
  src?: string;
  scenes?: Scene[];
  /** Everything that's said in a video, to read along. */
  words?: string;
}
export interface Scene {
  say: string;
  draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
}
/** What's on now, how far in, and what's next. */
export function onNow(list: Show[], now: number): { show: Show; into: number; next: { show: Show; at: number }[] } | null {
  const total = list.reduce((n, s) => n + s.secs, 0);
  if (!total) return null;
  let into = (now / 1000) % total;
  let i = 0;
  while (into >= list[i].secs) into -= list[i++].secs;
  let at = now + (list[i].secs - into) * 1000;
  const next = Array.from({ length: Math.min(3, list.length - 1 || 1) }, (_, k) => {
    const show = list[(i + 1 + k) % list.length];
    const row = { show, at };
    at += show.secs * 1000;
    return row;
  });
  return { show: list[i], into, next };
}

export const HOUSES: Record<TheaterId, { name: string; about: string; color: string }> = {
  t1: { name: "On the Job", about: "Clips from Proving Ground, our job simulators", color: "#FF6B4A" },
  t2: { name: "From Our Educators", about: "Videos by the people who teach on LULA", color: "#19C3A6" },
  t3: { name: "Quick Science", about: "Short cartoons about how things work", color: "#FFC93C" },
  t4: { name: "The Sky Show", about: "Lie back and look at space", color: "#8E7BFF" },
};
const CLIP = 24;
export const CLIPS: Show[] = [["orbit", "Fly a satellite"], ["ev", "Fix an EV charger"], ["gaming-pc", "Build a gaming PC"], ["hvac", "Heating and cooling"], ["go-live", "Run a live show"], ["electrical", "Wire a circuit"], ["subnet-it", "Plan a network"], ["low-voltage", "Run low-voltage cable"], ["data-center", "Inside a data center"]].map(([id, title]) => ({ title, secs: CLIP, src: `/videos/proving-ground/${id}.mp4` }));

/* The cartoons. t runs in seconds from the start of each scene. */

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const dot = (g: G, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fill();
};
const line = (g: G, pts: [number, number][], c: string, w: number, dash: number[] = []) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.setLineDash(dash);
  g.beginPath();
  pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y));
  g.stroke();
  g.setLineDash([]);
};
const sky = (g: G, w: number, h: number, a: string, b: string) => {
  const k = g.createLinearGradient(0, 0, 0, h);
  k.addColorStop(0, a);
  k.addColorStop(1, b);
  g.fillStyle = k;
  g.fillRect(0, 0, w, h);
};
const text = (g: G, s: string, x: number, y: number, px: number, c = "#FFFFFF") => {
  g.fillStyle = c;
  g.font = `800 ${px}px sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y);
};
const ease = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
const scatter = (i: number) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
const stars = (g: G, w: number, h: number, t: number, n = 130) => {
  g.fillStyle = "#050816";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const [x, y] = [scatter(i), scatter(i + 500)];
    g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    dot(g, x * w, y * h, 1 + (i % 4) * 0.7, i % 9 ? "#FFFFFF" : "#FFD9A0");
  }
  g.globalAlpha = 1;
};
const planet = (g: G, x: number, y: number, r: number, a: string, b: string) => {
  const k = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.1);
  k.addColorStop(0, a);
  k.addColorStop(1, b);
  dot(g, x, y, r, "#000");
  g.fillStyle = k;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
const rover = (g: G, x: number, y: number, s: number) => {
  g.fillStyle = "#F3F5FA";
  g.fillRect(x - 60 * s, y - 60 * s, 120 * s, 40 * s);
  g.fillStyle = "#0F1E45";
  g.fillRect(x + 24 * s, y - 96 * s, 14 * s, 38 * s);
  g.fillStyle = "#5CF2D6";
  g.fillRect(x + 14 * s, y - 110 * s, 40 * s, 20 * s);
  for (const k of [-40, 0, 40]) {
    dot(g, x + k * s, y - 14 * s, 17 * s, "#0F1E45");
    dot(g, x + k * s, y - 14 * s, 7 * s, "#C4CEE8");
  }
};
const house = (g: G, x: number, y: number, s: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x - 60 * s, y - 80 * s, 120 * s, 80 * s);
  g.fillStyle = "#0F1E45";
  g.beginPath();
  g.moveTo(x - 76 * s, y - 80 * s);
  g.lineTo(x, y - 140 * s);
  g.lineTo(x + 76 * s, y - 80 * s);
  g.fill();
  g.fillStyle = "#FFE79A";
  g.fillRect(x - 16 * s, y - 60 * s, 32 * s, 30 * s);
};

const SEC = 9;
const short = (title: string, scenes: Scene[], secs = SEC): Show => ({ title, secs: scenes.length * secs, scenes });
export const SHORTS: Show[] = [
  short("Why is the sky blue?", [
    { say: "Sunlight looks white. It's really every color, mixed.", draw(g, w, h, t) { sky(g, w, h, "#24407F", "#6F9BFF"); dot(g, w * 0.2, h * 0.45, 70 + Math.sin(t * 2) * 4, "#FFE27A"); ["#FF4B3A", "#FF9A3C", "#FFE14A", "#45D06A", "#4A8CFF", "#8A5CFF"].forEach((c, i) => line(g, [[w * 0.29, h * 0.45], [w * 0.29 + ease(t / 3) * w * 0.62, h * (0.45 + (i - 2.5) * 0.09 * ease(t / 3))]], c, 14)); } },
    { say: "Air is full of tiny bits, far too small to see. Light bumps into them.", draw(g, w, h, t) { sky(g, w, h, "#3D63B8", "#9CC4FF"); for (let i = 0; i < 60; i++) dot(g, ((i * 173) % 97) / 97 * w + Math.sin(t + i) * 10, ((i * 59) % 89) / 89 * h + Math.cos(t * 1.2 + i) * 10, 7, "#FFFFFFAA"); const x = ((t * 0.28) % 1.1) * w; line(g, [[x - 150, h * 0.5], [x, h * 0.5]], "#FFE27A", 12); } },
    { say: "Red light mostly goes straight through. Blue light bounces every which way.", draw(g, w, h, t) { sky(g, w, h, "#24407F", "#5C86D8"); dot(g, w / 2, h / 2, 26, "#FFFFFF"); const k = (t % 3) / 3; line(g, [[0, h * 0.42], [w * k * 1.2, h * 0.42]], "#FF4B3A", 12); line(g, [[0, h / 2], [Math.min(w / 2, w * k * 1.5), h / 2]], "#4A8CFF", 12); if (k > 0.33) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; const r = (k - 0.33) * w * 0.8; line(g, [[w / 2 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30], [w / 2 + Math.cos(a) * (30 + r), h / 2 + Math.sin(a) * (30 + r)]], "#7FB0FF", 7); } } },
    { say: "So blue comes at you from every part of the sky. At sunset, light crosses more air, the blue gets used up, and you see red.", draw(g, w, h, t) { const k = ease((t - 3) / 5); sky(g, w, h, k > 0.5 ? "#3B2A6B" : "#3D7BE0", k > 0.5 ? "#FF7A4A" : "#A9D2FF"); g.globalAlpha = 1 - Math.abs(k - 0.5) * 2; sky(g, w, h, "#4C5BB8", "#FFB08A"); g.globalAlpha = 1; dot(g, w * (0.3 + k * 0.4), h * (0.25 + k * 0.45), 60, k > 0.5 ? "#FF5A3C" : "#FFE27A"); g.fillStyle = "#14243F"; g.fillRect(0, h * 0.76, w, h); house(g, w * 0.25, h * 0.77, 0.9, "#24407F"); } },
  ]),
  short("How a message finds your phone", [
    { say: "You hit send. Your phone chops the message into small pieces, called packets.", draw(g, w, h, t) { sky(g, w, h, "#0F1E45", "#24407F"); g.fillStyle = "#F3F5FA"; g.fillRect(w * 0.1, h * 0.2, 190, 340); g.fillStyle = "#19C3A6"; const k = ease((t - 1.5) / 2); for (let i = 0; i < 5; i++) g.fillRect(w * 0.13 + k * (w * 0.3 + i * 92), h * 0.42 + (1 - k) * i * 14, 70, 14 + k * 50); if (k > 0.9) for (let i = 0; i < 5; i++) text(g, `${i + 1}`, w * 0.13 + w * 0.3 + i * 92 + 35, h * 0.42 + 33, 32, "#0F1E45"); } },
    { say: "Each piece has a number and an address on it, like a stack of postcards.", draw(g, w, h, t) { sky(g, w, h, "#19A78E", "#0F6E5E"); for (let i = 0; i < 3; i++) { const y = h * 0.2 + i * 130 + Math.sin(t * 2 + i) * 6; g.fillStyle = "#FFF6DC"; g.fillRect(w * 0.28, y, w * 0.44, 110); text(g, `Piece ${i + 1} of 5`, w * 0.41, y + 36, 28, "#0F1E45"); text(g, "To: your friend's phone", w * 0.46, y + 76, 24, "#7A3E18"); } } },
    { say: "The pieces can take different roads. Boxes called routers pass each one along.", draw(g, w, h, t) { sky(g, w, h, "#24305E", "#3B2A6B"); const n: [number, number][] = [[0.08, 0.5], [0.33, 0.22], [0.36, 0.76], [0.62, 0.3], [0.64, 0.72], [0.92, 0.5]]; const p = n.map(([x, y]) => [x * w, y * h] as [number, number]); const roads = [[0, 1, 3, 5], [0, 2, 4, 5], [0, 1, 4, 5], [0, 2, 3, 5]]; for (const r of roads) line(g, r.map((i) => p[i]), "#6B78B8", 6); p.forEach(([x, y], i) => { dot(g, x, y, i % 5 ? 28 : 40, i % 5 ? "#C4CEE8" : "#FFC93C"); }); for (let i = 0; i < 5; i++) { const k = (((t * 0.3 + i * 0.17) % 1) * 3); const r = roads[i % 4]; const a = p[r[Math.floor(k)]]; const b = p[r[Math.floor(k) + 1]]; const f = k % 1; const [x, y] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; g.fillStyle = "#19C3A6"; g.fillRect(x - 22, y - 18, 44, 36); text(g, `${i + 1}`, x, y + 1, 24, "#0F1E45"); } } },
    { say: "Your friend's phone puts them back in order. If piece 4 is missing, it asks for piece 4 again.", draw(g, w, h, t) { sky(g, w, h, "#0F1E45", "#24407F"); const late = ease((t - 4) / 1.5); [1, 2, 3, 4, 5].forEach((n, i) => { const x = w * 0.18 + i * w * 0.14; if (n === 4 && late < 0.02) { g.strokeStyle = "#FFC93C"; g.lineWidth = 6; g.setLineDash([12, 10]); g.strokeRect(x, h * 0.4, 90, 90); g.setLineDash([]); return text(g, "?", x + 45, h * 0.4 + 46, 48, "#FFC93C"); } const y = h * 0.4 - (n === 4 ? (1 - late) * h * 0.5 : 0); g.fillStyle = "#19C3A6"; g.fillRect(x, y, 90, 90); text(g, `${n}`, x + 45, y + 46, 48, "#0F1E45"); }); } },
  ]),
  short("Why satellites don't fall down", [
    { say: "Throw a ball. It goes forward, and it falls. Throw it harder and it lands farther away.", draw(g, w, h, t) { sky(g, w, h, "#6FB6FF", "#DDF1FF"); g.fillStyle = "#5E8C4A"; g.fillRect(0, h * 0.8, w, h); [0.3, 0.55, 0.85].forEach((far, i) => { const k = Math.min(1, Math.max(0, (t - i * 2) / 1.8)); if (!k) return; const pts = Array.from({ length: 24 }, (_, j) => { const q = (j / 23) * k; return [w * 0.1 + q * w * far, h * 0.4 + q * q * h * 0.4] as [number, number]; }); line(g, pts, "#FFFFFF", 5, [10, 10]); dot(g, ...pts.at(-1)!, 16, "#FF6B4A"); }); } },
    { say: "Now remember the Earth is round. Throw hard enough, and the ground curves away as fast as the ball falls.", draw(g, w, h, t) { stars(g, w, h, t); planet(g, w / 2, h * 1.35, h * 0.95, "#5FA8FF", "#1B4FA0"); [0.5, 0.9, 1.6].forEach((far, i) => { const k = Math.min(1, Math.max(0, (t - i * 1.6) / 2)); const pts = Array.from({ length: 30 }, (_, j) => { const a = -Math.PI / 2 + (j / 29) * k * far * 0.62; const r = h * 0.95 + 70 - (i < 2 ? (((j / 29) * k) ** 2) * 70 : 0); return [w / 2 + Math.cos(a) * r, h * 1.35 + Math.sin(a) * r] as [number, number]; }); if (k > 0) line(g, pts, ["#FFC93C", "#FF8FC0", "#5CF2D6"][i], 5); }); } },
    { say: "That's an orbit. A satellite is falling the whole time. It keeps missing.", draw(g, w, h, t) { stars(g, w, h, t); planet(g, w / 2, h / 2, h * 0.24, "#7FC0FF", "#1B4FA0"); g.strokeStyle = "#FFFFFF55"; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, h * 0.38, 0, TAU); g.stroke(); const a = t * 0.9; const [x, y] = [w / 2 + Math.cos(a) * h * 0.38, h / 2 + Math.sin(a) * h * 0.38]; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#6F9BFF"; g.fillRect(-9, -52, 18, 104); g.fillStyle = "#F3F5FA"; g.fillRect(-16, -16, 32, 32); g.restore(); } },
    { say: "The space station goes about 17,500 miles an hour, and gets around the whole world in about 90 minutes.", draw(g, w, h, t) { stars(g, w, h, t); planet(g, w / 2, h * 1.5, h * 1.02, "#7FC0FF", "#1B4FA0"); const x = ((t * 0.16) % 1.2) * w - w * 0.1; g.fillStyle = "#C4CEE8"; g.fillRect(x - 70, h * 0.32, 140, 14); for (const k of [-64, -36, 36, 64]) { g.fillStyle = "#F2A93B"; g.fillRect(x + k - 9, h * 0.32 - 44, 18, 102); } g.fillStyle = "#FFFFFF"; g.fillRect(x - 16, h * 0.32 - 14, 32, 42); text(g, `${Math.round(Math.min(90, t * 12))} minutes`, w / 2, h * 0.66, 54, "#FFC93C"); } },
  ]),
  short("How a robot sees a wall in the dark", [
    { say: "This rover has no camera. It chirps, too high for you to hear, and then it listens.", draw(g, w, h, t) { sky(g, w, h, "#171B3A", "#2C2456"); g.fillStyle = "#3B2F55"; g.fillRect(0, h * 0.78, w, h); rover(g, w * 0.22, h * 0.78, 1.4); for (let i = 0; i < 4; i++) { const r = ((t * 170 + i * 90) % 360) + 20; g.strokeStyle = `rgba(92,242,214,${1 - r / 380})`; g.lineWidth = 7; g.beginPath(); g.arc(w * 0.27, h * 0.56, r, -0.5, 0.5); g.stroke(); } } },
    { say: "The sound hits a wall and comes back. The farther the wall, the longer it takes.", draw(g, w, h, t) { sky(g, w, h, "#171B3A", "#2C2456"); g.fillStyle = "#3B2F55"; g.fillRect(0, h * 0.78, w, h); rover(g, w * 0.18, h * 0.78, 1.2); g.fillStyle = "#FF6B4A"; g.fillRect(w * 0.86, h * 0.2, 40, h * 0.58); const k = (t * 0.45) % 1; const x = w * (0.26 + (k < 0.5 ? k * 2 : 2 - k * 2) * 0.58); g.strokeStyle = k < 0.5 ? "#5CF2D6" : "#FFC93C"; g.lineWidth = 9; g.beginPath(); g.arc(x - (k < 0.5 ? 60 : -60), h * 0.56, 60, k < 0.5 ? -0.8 : Math.PI - 0.8, k < 0.5 ? 0.8 : Math.PI + 0.8); g.stroke(); } },
    { say: "Sound goes about 343 meters every second. Time the trip, multiply, then cut it in half, since the sound went there and back.", draw(g, w, h, t) { sky(g, w, h, "#24407F", "#0F1E45"); ["343 meters a second", "x 0.01 seconds", "= 3.43 meters, there and back", "÷ 2 = about 1.7 meters to the wall"].forEach((s, i) => { g.globalAlpha = ease(t - i * 1.6); text(g, s, w / 2, h * (0.2 + i * 0.17), i === 3 ? 50 : 42, i === 3 ? "#FFC93C" : "#FFFFFF"); }); g.globalAlpha = 1; } },
    { say: "Bats and dolphins do this too. So do the sensors on a lot of car bumpers.", draw(g, w, h, t) { sky(g, w, h, "#3B2A6B", "#14143A"); const y = h * 0.36 + Math.sin(t * 3) * 24; g.fillStyle = "#0A0A1E"; const f = Math.sin(t * 9) * 40; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * 0.32, y); g.quadraticCurveTo(w * 0.32 + s * 90, y - 80 - f, w * 0.32 + s * 170, y + f); g.quadraticCurveTo(w * 0.32 + s * 80, y + 10, w * 0.32, y + 34); g.fill(); } dot(g, w * 0.32, y, 28, "#0A0A1E"); g.fillStyle = "#FF6B4A"; g.fillRect(w * 0.6, h * 0.5, 260, 70); g.fillRect(w * 0.65, h * 0.4, 150, 70); for (const x of [0.65, 0.83]) dot(g, w * x, h * 0.64, 34, "#0A0A1E"); for (let i = 0; i < 3; i++) { const r = ((t * 80 + i * 40) % 120) + 10; g.strokeStyle = `rgba(92,242,214,${1 - r / 140})`; g.lineWidth = 6; g.beginPath(); g.arc(w * 0.6, h * 0.55, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); } } },
  ]),
];

const SPACE = 11;
export const SKY_SHOW: Show[] = [
  short("Our corner of space", [
    { say: "Everything you've ever known is on this one.", draw(g, w, h, t) { stars(g, w, h, t); planet(g, w / 2, h / 2, 40 + ease(t / 6) * h * 0.2, "#7FC0FF", "#123A80"); g.globalAlpha = 0.7; const r = 40 + ease(t / 6) * h * 0.2; for (let i = 0; i < 5; i++) dot(g, w / 2 + Math.sin(t * 0.2 + i * 1.5) * r * 0.55, h / 2 + Math.cos(i * 2.1) * r * 0.5, r * (0.14 + (i % 3) * 0.05), "#5E9E5A"); g.globalAlpha = 1; } },
    { say: "The Moon turns once each time it goes around us. That's why we always see the same side.", draw(g, w, h, t) { stars(g, w, h, t); planet(g, w / 2, h / 2, h * 0.14, "#7FC0FF", "#123A80"); const a = t * 0.55; const [x, y] = [w / 2 + Math.cos(a) * h * 0.34, h / 2 + Math.sin(a) * h * 0.34]; planet(g, x, y, h * 0.06, "#F3F3F0", "#7F7F88"); dot(g, x - Math.cos(a) * h * 0.035, y - Math.sin(a) * h * 0.035, h * 0.016, "#FF6B4A"); } },
    { say: "The Sun is so far away that its light takes about 8 minutes to get here.", draw(g, w, h, t) { stars(g, w, h, t); for (let i = 5; i > 0; i--) { g.globalAlpha = 0.14; dot(g, w * 0.12, h / 2, h * 0.2 + i * 22 + Math.sin(t * 2 + i) * 6, "#FFB03C"); } g.globalAlpha = 1; dot(g, w * 0.12, h / 2, h * 0.2, "#FFDF6A"); planet(g, w * 0.9, h / 2, 22, "#7FC0FF", "#123A80"); const k = (t % 8) / 8; line(g, [[w * 0.25, h / 2], [w * (0.25 + k * 0.62), h / 2]], "#FFF3B8", 5); text(g, `${Math.min(8, Math.floor(k * 8.4))} min`, w * (0.25 + k * 0.6), h * 0.4, 38, "#FFF3B8"); } },
    { say: "A day on Mars is 24 hours and 37 minutes. You'd get to sleep in.", draw(g, w, h, t) { stars(g, w, h, t); planet(g, w / 2, h / 2, h * 0.3, "#F08A5C", "#7A2A1A"); g.save(); g.beginPath(); g.arc(w / 2, h / 2, h * 0.3, 0, TAU); g.clip(); for (let i = 0; i < 9; i++) { const x = ((i * 0.23 + t * 0.05) % 1.4) - 0.2; dot(g, w / 2 + (x - 0.5) * h * 0.72, h / 2 + Math.sin(i * 2.4) * h * 0.2, h * (0.02 + (i % 3) * 0.013), "#8E3A24AA"); } dot(g, w / 2, h * 0.19, h * 0.07, "#FFFFFFCC"); g.restore(); } },
  ], SPACE),
  short("The big ones", [
    { say: "Jupiter is the biggest planet. Eleven Earths would fit side by side across it.", draw(g, w, h, t) { stars(g, w, h, t); const r = h * 0.36; planet(g, w / 2, h / 2, r, "#F3D9B0", "#9A5F38"); g.save(); g.beginPath(); g.arc(w / 2, h / 2, r, 0, TAU); g.clip(); g.globalAlpha = 0.45; [-0.6, -0.28, 0.08, 0.42].forEach((y, i) => { g.fillStyle = i % 2 ? "#A8683E" : "#C98A5A"; g.fillRect(w / 2 - r, h / 2 + y * r, r * 2, r * 0.17); }); g.globalAlpha = 1; g.fillStyle = "#C4513A"; g.beginPath(); g.ellipse(w / 2 + r * 0.35, h / 2 + r * 0.42, r * 0.17, r * 0.1, 0, 0, TAU); g.fill(); g.restore(); const n = Math.min(11, Math.floor(t * 1.6)); for (let i = 0; i < n; i++) planet(g, w / 2 - r + (r * 2 * (i + 0.5)) / 11.2, h / 2 - r * 0.1, r / 11.2, "#7FC0FF", "#123A80"); } },
    { say: "Saturn's rings look solid. They're billions of chunks, mostly ice, all circling together.", draw(g, w, h, t) { stars(g, w, h, t); const [x, y, r] = [w / 2, h / 2, h * 0.2]; const ring = (from: number, to: number) => [1.45, 1.65, 1.85, 2.05, 2.25].forEach((k, i) => { g.strokeStyle = ["#D9C08F", "#F0DDB0", "#B89A6A", "#E6D09C", "#CDB382"][i]; g.lineWidth = r * 0.15; g.beginPath(); g.ellipse(x, y, r * k, r * k * 0.3, -0.25, from, to); g.stroke(); }); ring(Math.PI, TAU); planet(g, x, y, r, "#F6E3B4", "#9C7A42"); ring(0, Math.PI); for (let i = 0; i < 26; i++) { const a = t * 0.35 + i * 0.24; const k = 1.42 + (i % 5) * 0.2; const [u, v] = [Math.cos(a) * r * k, Math.sin(a) * r * k * 0.3]; if (Math.sin(a) > 0) dot(g, x + u * Math.cos(-0.25) - v * Math.sin(-0.25), y + u * Math.sin(-0.25) + v * Math.cos(-0.25), 4, "#FFFFFF"); } } },
    { say: "Stars come in colors. Red ones are cooler, and blue ones are the hottest.", draw(g, w, h, t) { stars(g, w, h, t); ["#FF6A4A", "#FFB35C", "#FFF0B0", "#FFFFFF", "#8FB8FF"].forEach((c, i) => { const x = w * (0.14 + i * 0.18); const r = 38 + Math.sin(t * 2 + i) * 4; g.globalAlpha = 0.25; dot(g, x, h * 0.45, r * 1.7, c); g.globalAlpha = 1; dot(g, x, h * 0.45, r * ease(t - i * 0.6), c); }); text(g, "cooler", w * 0.14, h * 0.66, 34, "#FF9A80"); text(g, "hotter", w * 0.86, h * 0.66, 34, "#A9C8FF"); } },
    { say: "Find three stars in a row and you've found Orion's belt. The red star at his shoulder is Betelgeuse.", draw(g, w, h, t) { stars(g, w, h, t, 90); const p: Record<string, [number, number]> = { a: [0.4, 0.16], b: [0.6, 0.2], c: [0.46, 0.45], d: [0.5, 0.43], e: [0.54, 0.41], f: [0.42, 0.72], g: [0.62, 0.7] }; const at = (k: string) => [p[k][0] * w, p[k][1] * h] as [number, number]; g.globalAlpha = ease((t - 2) / 2); [["a", "b"], ["a", "c"], ["b", "e"], ["c", "d"], ["d", "e"], ["c", "f"], ["e", "g"], ["f", "g"]].forEach(([u, v]) => line(g, [at(u), at(v)], "#8FB8FF88", 3)); g.globalAlpha = 1; for (const k in p) dot(g, ...at(k), k === "a" || k === "g" ? 13 : 9, k === "a" ? "#FF7A4A" : k === "g" ? "#A9C8FF" : "#FFFFFF"); g.globalAlpha = ease(t - 5); text(g, "Betelgeuse", w * 0.26, h * 0.16, 34, "#FF9A70"); g.globalAlpha = 1; } },
  ], SPACE),
];
export const WORDS = (s: Show) => s.words ?? s.scenes?.map((x) => x.say).join(" ") ?? "";

/** Draws a cartoon, with its words along the bottom. */
export function drawShow(g: CanvasRenderingContext2D, w: number, h: number, show: Show, into: number) {
  const list = show.scenes!;
  const each = show.secs / list.length;
  const i = Math.min(list.length - 1, Math.floor(into / each));
  const t = into - i * each;
  g.save();
  list[i].draw(g, w, h, t);
  g.restore();
  g.globalAlpha = 1;
  // Words.
  g.font = "700 30px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const rows: string[] = [""];
  for (const word of list[i].say.split(" ")) {
    const next = `${rows.at(-1)} ${word}`.trim();
    if (g.measureText(next).width > w * 0.84) rows.push(word);
    else rows[rows.length - 1] = next;
  }
  const tall = rows.length * 38 + 20;
  g.fillStyle = "rgba(5,8,22,0.86)";
  g.fillRect(0, h - tall, w, tall);
  g.fillStyle = "#FFFFFF";
  rows.forEach((r, k) => g.fillText(r, w / 2, h - tall + 29 + k * 38));
  // A soft cut between scenes.
  const dim = Math.max(0, 1 - Math.min(t, each - t) / 0.35);
  if (dim > 0) {
    g.fillStyle = `rgba(5,8,22,${dim})`;
    g.fillRect(0, 0, w, h - tall);
  }
}
