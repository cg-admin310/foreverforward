// The five subjects every LULA game, project and explore gives points in. Kids see
// them as what grows on their planet (planet.ts). The code still says bucket.

export const BUCKETS = [
  { id: "math", name: "Math", color: "#FF6B4A", about: "Numbers, ratios, money, rhythm" },
  { id: "words", name: "Words", color: "#FFC93C", about: "Reading, writing, grammar" },
  { id: "science", name: "Science", color: "#19C3A6", about: "Forces, energy, machines" },
  { id: "talk", name: "Talk", color: "#6F9BFF", about: "Speaking up, listening, working it out" },
  { id: "mind", name: "Mind", color: "#FF8FC0", about: "Feelings, focus, rest" },
] as const;

export type BucketId = (typeof BUCKETS)[number]["id"];
export type Points = Record<BucketId, number>;

export const NO_POINTS: Points = { math: 0, words: 0, science: 0, talk: 0, mind: 0 };
export const bucket = (id: BucketId) => BUCKETS.find((b) => b.id === id)!;
export const totalPoints = (p: Points) => BUCKETS.reduce((n, b) => n + p[b.id], 0);
