// Which printer the lab shows. The course's own printer is an open-frame
// bed-slinger; a sponsor's lab can show an enclosed printer instead, shaped
// like the model they make for classrooms, with their name on the front and
// their multicolor unit on top.
//
// Read from the scene config's `printer` key:
//   { style: "enclosed", shape: "cube" | "compact", wordmark: "Name",
//     unitLabel: "Color Unit", slots: 4, colors: ["#..", ...] }
// Anything missing falls back to the bed-slinger, so existing labs don't change.

export interface PrinterLook {
  style: "bedslinger" | "enclosed";
  /** Enclosed only: a squared-off CoreXY cabinet, or a smaller rounded kids' printer. */
  shape: "cube" | "compact";
  /** The name on the printer's front, or null for none. */
  wordmark: string | null;
  /** The multicolor unit's name, or null when the printer feeds one spool. */
  unitLabel: string | null;
  /** Spools in the unit (1 to 4). */
  slots: number;
  /** One color per spool; the print uses them bottom to top. */
  colors: string[];
  /** Enclosed only: the top lifts too, so the unit sits beside the printer instead of on it. */
  lid: boolean;
}

const HEX = /^#[0-9a-f]{6}$/i;
const SPARE = ["#F1F1EC", "#F2A93B", "#3E8EDE"];

export function lookFrom(config: Record<string, unknown> | undefined, brand: { name: string; primary: string; accent: string; isSponsor?: boolean }): PrinterLook {
  const raw = (config?.printer ?? null) as Record<string, unknown> | null;
  const enclosed = raw?.style === "enclosed";
  const slots = Math.max(1, Math.min(4, Math.round(Number(raw?.slots) || (raw?.unitLabel ? 4 : 1))));
  const given = Array.isArray(raw?.colors) ? (raw.colors as unknown[]).filter((c): c is string => typeof c === "string" && HEX.test(c)) : [];
  // Missing spools get everyday filament colors: white, marigold, sky blue.
  const colors = [...(given.length ? given : [brand.primary]), ...SPARE].slice(0, slots);
  return {
    style: enclosed ? "enclosed" : "bedslinger",
    shape: raw?.shape === "compact" ? "compact" : "cube",
    wordmark: typeof raw?.wordmark === "string" && raw.wordmark.trim() ? raw.wordmark.trim().slice(0, 28) : enclosed && brand.isSponsor ? brand.name : null,
    unitLabel: typeof raw?.unitLabel === "string" && raw.unitLabel.trim() ? raw.unitLabel.trim().slice(0, 24) : null,
    slots: enclosed ? slots : 1,
    colors: enclosed ? colors : [brand.primary],
    lid: enclosed && raw?.lid === true,
  };
}

/** The color of band `i` of `count`, split evenly from bottom to top across the spools. */
export function bandColor(look: PrinterLook, i: number, count: number): string | null {
  if (look.style !== "enclosed" || look.colors.length < 2 || count < 1) return null;
  const k = Math.min(look.colors.length - 1, Math.floor((i / count) * look.colors.length));
  return look.colors[k];
}
