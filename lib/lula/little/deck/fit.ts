// Make It Fit: put an afternoon together. Every slot is 30 minutes.

export interface Task { id: string; name: string; len: number; color: string }
export type Rule =
  | { kind: "before"; a: string; b: string; says: string }
  | { kind: "by"; a: string; at: number; says: string }
  | { kind: "from"; a: string; at: number; says: string }
  | { kind: "gap"; a: string; b: string; says: string };
export interface Day { name: string; start: number; slots: number; set: { name: string; at: number; len: number }[]; tasks: Task[]; rules: Rule[] }
const t = (id: string, name: string, len: number, color: string): Task => ({ id, name, len, color });
const [RED, YEL, BLU, GRN, PUR] = ["#ff9d76", "#ffc542", "#8fb7ff", "#4fd8c4", "#c5a3ff"];
/** `start` is in half hours after noon. 3:00 is 6. */
export const DAYS: Day[] = [
  { name: "A short one", start: 6, slots: 4, set: [], tasks: [t("hw", "Homework", 2, BLU), t("play", "Play outside", 2, GRN)], rules: [{ kind: "before", a: "hw", b: "play", says: "Homework comes before you play outside." }] },
  { name: "Snack first", start: 6, slots: 5, set: [], tasks: [t("snack", "Snack", 1, YEL), t("hw", "Homework", 2, BLU), t("game", "Game time", 2, PUR)], rules: [{ kind: "before", a: "snack", b: "hw", says: "You can't think hungry. Snack before homework." }, { kind: "before", a: "hw", b: "game", says: "Homework comes before the game." }] },
  { name: "Dinner is at 6", start: 6, slots: 9, set: [{ name: "Dinner", at: 6, len: 1 }], tasks: [t("prac", "Practice", 3, RED), t("hw", "Homework", 2, BLU), t("read", "Read", 1, YEL), t("game", "Game time", 2, PUR)], rules: [{ kind: "by", a: "prac", at: 5, says: "Practice has to end by 5:30." }, { kind: "before", a: "hw", b: "game", says: "Homework comes before the game." }] },
  { name: "Sunlight", start: 6, slots: 8, set: [{ name: "Dinner", at: 5, len: 1 }], tasks: [t("bike", "Ride bikes", 2, GRN), t("hw", "Homework", 3, BLU), t("show", "A show", 2, PUR)], rules: [{ kind: "by", a: "bike", at: 3, says: "It gets dark. Be back from your bike by 4:30." }, { kind: "before", a: "hw", b: "show", says: "Homework comes before the show." }] },
  { name: "Call Grandma", start: 6, slots: 10, set: [{ name: "Dinner", at: 6, len: 1 }], tasks: [t("call", "Call Grandma", 1, YEL), t("hw", "Homework", 2, BLU), t("chore", "Dishes", 1, RED), t("draw", "Draw", 2, PUR), t("out", "Outside", 2, GRN)], rules: [{ kind: "from", a: "chore", at: 7, says: "You can't wash the dinner dishes before dinner." }, { kind: "by", a: "call", at: 2, says: "Grandma goes out at 4. Finish your call by then." }, { kind: "by", a: "out", at: 5, says: "Come in from outside by 5:30." }] },
  { name: "Two hard things", start: 6, slots: 9, set: [{ name: "Dinner", at: 5, len: 1 }], tasks: [t("math", "Math", 2, BLU), t("essay", "Write a story", 2, RED), t("walk", "Walk the dog", 1, GRN), t("game", "Game time", 2, PUR)], rules: [{ kind: "gap", a: "math", b: "essay", says: "Give your brain a break. Don't put math and writing back to back." }, { kind: "by", a: "walk", at: 4, says: "The dog can't wait past 5:00." }, { kind: "before", a: "essay", b: "game", says: "Finish your story before the game." }] },
  { name: "Big day tomorrow", start: 6, slots: 10, set: [{ name: "Haircut", at: 2, len: 2 }, { name: "Dinner", at: 6, len: 1 }], tasks: [t("hw", "Homework", 2, BLU), t("study", "Study", 2, RED), t("pack", "Pack your bag", 1, YEL), t("rest", "Do nothing", 1, GRN), t("bath", "Bath", 1, PUR)], rules: [{ kind: "from", a: "pack", at: 7, says: "Pack your bag after dinner, so nothing gets left out." }, { kind: "gap", a: "hw", b: "study", says: "Don't put homework and studying back to back." }, { kind: "from", a: "bath", at: 9, says: "Bath is last, at 7:30." }] },
  { name: "Party at 6", start: 6, slots: 10, set: [{ name: "The party", at: 6, len: 4 }], tasks: [t("hw", "Homework", 2, BLU), t("wrap", "Wrap the gift", 1, YEL), t("card", "Make a card", 1, RED), t("dress", "Get dressed", 1, PUR), t("rest", "Rest", 1, GRN)], rules: [{ kind: "before", a: "card", b: "wrap", says: "The card goes inside, so make it before you wrap." }, { kind: "from", a: "dress", at: 5, says: "Get dressed right before the party." }, { kind: "gap", a: "hw", b: "card", says: "Take a break between homework and the card." }, { kind: "before", a: "wrap", b: "hw", says: "Wrap the gift before homework. Somebody's picking up the tape." }] },
];
export const clock = (d: Day, at: number) => {
  const n = d.start + at;
  return `${Math.floor(n / 2) || 12}:${n % 2 ? "30" : "00"}`;
};
export type Plan = Record<string, number>;
export const fits = (d: Day, p: Plan, id: string, at: number) => {
  const len = d.tasks.find((x) => x.id === id)!.len;
  if (at + len > d.slots) return false;
  const busy = [...d.set, ...d.tasks.filter((x) => x.id !== id && x.id in p).map((x) => ({ at: p[x.id], len: x.len }))];
  return busy.every((x) => at >= x.at + x.len || at + len <= x.at);
};
export function broken(d: Day, p: Plan): Rule[] {
  const end = (id: string) => p[id] + d.tasks.find((x) => x.id === id)!.len;
  return d.rules.filter((r) => (r.kind === "before" ? end(r.a) > p[r.b] : r.kind === "by" ? end(r.a) > r.at : r.kind === "from" ? p[r.a] < r.at : end(r.a) === p[r.b] || end(r.b) === p[r.a]));
}
