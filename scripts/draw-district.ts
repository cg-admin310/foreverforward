// Draws the map of Eastbank from the same plan it's built from: lib/lula/district.ts.
//   npx tsx scripts/draw-district.ts
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { BEDS, BLOCKS, BRIDGES, BUILDINGS, GREENHOUSES, HALF, HUBS, PARK, RIVER, STREETS, TRACKS, WATER, spots, type TrackId } from "../lib/lula/district";

const [PAD, BIG] = [10, HALF * 2];
const rect = (x: number, z: number, w: number, d: number, fill: string, more = "") => `<rect x="${(x - w).toFixed(1)}" y="${(z - d).toFixed(1)}" width="${(w * 2).toFixed(1)}" height="${(d * 2).toFixed(1)}" fill="${fill}" ${more}/>`;
const area = ([a, b, c, d]: readonly number[], fill: string, more = "") => rect((a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, fill, more);
const path = (id: TrackId) => "M" + spots(TRACKS[id]).filter((l) => l.s >= 0 && l.s <= TRACKS[id].end).map((l) => `${l.x.toFixed(1)} ${l.z.toFixed(1)}`).join("L");
const say = (t: string, x: number, z: number, size: number, fill = "#fff", turn = 0, back = "") => `<text x="${x}" y="${z}" font-size="${size}" fill="${fill}" font-weight="800" text-anchor="middle" dominant-baseline="middle" font-family="Archivo,Arial,sans-serif" ${turn ? `transform="rotate(${turn} ${x} ${z})"` : ""} ${back ? `stroke="${back}" stroke-width="${size / 4}" paint-order="stroke" stroke-linejoin="round"` : ""}>${t}</text>`;
const TINT = { homes: "#d8b9a2", shops: "#e8cfa6", works: "#b9bfd6", tower: "#efe6d8", hub: "#ffc93c" };
const NAMES = { theater: "Theater", arcade: "Arcade", mall: "Mall", museum: "Museum" };
export const map = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-HALF - PAD} ${-HALF - PAD} ${BIG + PAD * 2} ${BIG + PAD * 2}">
<rect x="${-HALF - PAD}" y="${-HALF - PAD}" width="100%" height="100%" fill="#7f9f6a"/>
${area([-HALF, -HALF, HALF, HALF], "#c9b8a4")}${area([Math.max(RIVER[0], -HALF - PAD), RIVER[1], RIVER[2], RIVER[3]], "#3f8fb8")}${area(PARK, "#6fa95b")}
${area([-HALF - PAD, -127.5, HALF + PAD, -123.5], "#24365c")}
${STREETS.map((s) => area(s.r, s.alley ? "#a99a92" : "#ecdfd0")).join("")}
${rect(0, 0, 24, 24, "#ecdfd0", 'rx="24"')}
${GREENHOUSES.map((g) => rect(g.x, g.z, g.w, g.d, "#bfeedd", 'rx="2"')).join("")}${BRIDGES.map(([x, z, w, d]) => rect(x, z, w, d, "#7fd8cf", 'rx="1.5"')).join("")}
${BLOCKS.map(([x, z, w, d]) => rect(x, z, w, d, "#e07b4a")).join("")}
${BUILDINGS.map((b) => (b.style === "tower" ? `<circle cx="${b.x}" cy="${b.z}" r="${b.w}" fill="${TINT.tower}" stroke="#6fa95b" stroke-width="1.6"/>` : rect(b.x, b.z, b.w - 0.3, b.d - 0.3, TINT[b.style], 'rx="1"'))).join("")}
${BEDS.map((b) => rect(b.x, b.z, b.w, b.d, "#4e9a3e", 'rx="0.8"')).join("")}
${WATER.map((w) => area(w, "#3f8fb8")).join("")}
<path d="${path("sky-dash")}" fill="none" stroke="#6f4fd6" stroke-width="2.6" stroke-dasharray="6 3.4" stroke-linecap="round"/>
<path d="${path("street-dash")}" fill="none" stroke="#e8542f" stroke-width="2.6" stroke-linejoin="round"/>
${Object.entries(HUBS).map(([id, b]) => rect(b.x, b.z, b.w, b.d, TINT.hub, 'rx="3"') + say(NAMES[id as keyof typeof NAMES], b.x, b.z, 6.4, "#0f1e45")).join("")}
<circle r="4.6" fill="#5cf2e0" stroke="#0f1e45"/>
${say("Sunline Street", 0, -51.6, 4.6, "#0f1e45", 0, "#ecdfd0")}${say("South Street", -14, 70, 4.6, "#0f1e45", 0, "#ecdfd0")}${say("River Street", -53.6, 20, 4.6, "#0f1e45", 90, "#ecdfd0")}${say("Market Street", 58.4, 30, 4.6, "#0f1e45", 90, "#ecdfd0")}
${say("Canal Alley", 82, 5, 4.4, "#0f1e45", 90, "#ecdfd0")}${say("Back Alley", 4, -84, 4.4, "#0f1e45", 0, "#ecdfd0")}${say("Lantern Lane", -10, 103, 4.4, "#0f1e45", 0, "#ecdfd0")}${say("River", -109, 30, 5.4, "#fff", 90)}${say("Park", -72, 32, 5, "#fff")}
${say("To Downtown", -110, -106, 4, "#4a2fb0", 0, "#fff")}${say("To the red ground", 104, 112, 4, "#4a2fb0", 0, "#fff")}${say("Train line", 0, -125.4, 3.6)}
</svg>`;
writeFileSync("public/images/lula/district-map.svg", map);
if (process.argv[2]) void sharp(Buffer.from(map), { density: 420 }).resize(1500).png().toFile(process.argv[2]);
