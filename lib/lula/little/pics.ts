export const PICS = ["cat", "sun", "hat", "bee", "bus", "fish", "star", "boat", "tree", "moon", "frog", "bird", "house", "apple", "flower", "rocket", "turtle", "cactus", "rainbow", "cloud", "water", "seed", "sprout", "wilt", "pale", "ladybug", "pizza", "cookie", "book"] as const;
export type PicId = (typeof PICS)[number];
