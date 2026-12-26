// What a tutor's page can look like, and the hours they teach. Safe anywhere.

export const PATTERNS = ["orbit", "waves", "grid", "burst"] as const;
export type Pattern = (typeof PATTERNS)[number];
export const TUTOR_COLORS = ["#FFC93C", "#6F9BFF", "#19C3A6", "#FF8FC0", "#FF6B4A", "#B79CFF", "#8FE3F2", "#FFFFFF"];
export const TUTOR_BACKS = ["#0F1E45", "#3A1440", "#0E3B3A", "#4A1B12", "#1F2A2E", "#2B1E5C"];
export interface Slot {
  day: number;
  from: string;
  to: string;
  kind: "one" | "group";
}
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "a.m." : "p.m."}`;
};
export const slotText = (s: Slot) => `${DAYS[s.day]}, ${clock(s.from)} to ${clock(s.to)}`;

export const MAX_VIDEO = 50 * 1024 * 1024;
export const MAX_PHOTO = 5 * 1024 * 1024;
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
