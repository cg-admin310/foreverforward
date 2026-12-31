import "server-only";
// Forty pretend rewards for test mode, one for each picture TJ made
// (Franchise/lula_world/Rewards_01). Every one is stock: it has a count, a
// price in points, a place it's kept, and sizes or codes when it needs them.
// Teens and Littles each get their own shelf; nothing here sits on both.
// The names on the gift cards are samples. Nobody has agreed to donate them.

import type { Kind } from "../rewards";
import type { School } from "../school";

const TEENS: School[] = ["middle", "high"];
const LITTLE: School[] = ["elementary"];
export type From = "store" | "shoes" | "screen";
export interface SampleReward {
  pic: string;
  title: string;
  about: string;
  kind: Kind;
  points: number;
  /** What it would cost in a store, in dollars. Only staff see this. */
  worth: number;
  schools: School[];
  /** How many of each size. A plain number when it comes one way. */
  stock: number | [string, number][];
  /** Where it's kept. Things with no shelf are codes, sent to the parent. */
  bin?: string;
  from: From;
  /** Days since it came in. Under 14 it wears a "New" tag. */
  days: number;
  each?: number;
  /** The avatar's copy at the mall. */
  wear?: string;
}
const SIZES = (s: number, m: number, l: number, xl: number): [string, number][] => [["S", s], ["M", m], ["L", l], ["XL", xl]];

export const SAMPLE_REWARDS: SampleReward[] = [
  { pic: "nike-high-tops", wear: "shoes:6", title: "Nike high-tops", about: "Red, black and white. Brand new, in the box.", kind: "shoes", points: 7500, worth: 125, schools: TEENS, stock: [["6", 2], ["7", 3], ["8", 4], ["9", 3], ["10", 2]], bin: "Rack 1", from: "shoes", days: 2 },
  { pic: "nike-kids", title: "Nike sneakers, kids' sizes", about: "White with orange soles, and a loop to pull them on.", kind: "shoes", points: 3900, worth: 65, schools: LITTLE, stock: [["11", 2], ["12", 3], ["13", 3], ["1", 4], ["2", 2]], bin: "Rack 1", from: "shoes", days: 2 },
  { pic: "retro-runners", wear: "shoes:7", title: "Retro runners", about: "Silver mesh with a flash of bright green.", kind: "shoes", points: 6000, worth: 100, schools: TEENS, stock: [["7", 2], ["8", 3], ["9", 3], ["10", 1]], bin: "Rack 2", from: "shoes", days: 20 },
  { pic: "pastel-sneakers", wear: "shoes:8", title: "Lavender platform sneakers", about: "Thick soles and big soft laces.", kind: "shoes", points: 5400, worth: 90, schools: TEENS, stock: [["5", 2], ["6", 3], ["7", 3], ["8", 2]], bin: "Rack 2", from: "shoes", days: 8 },
  { pic: "heavyweight-hoodie", wear: "top:12", title: "LULA heavyweight hoodie", about: "Navy with gold stitching. Thick, soft and roomy.", kind: "clothes", points: 2700, worth: 45, schools: TEENS, stock: SIZES(4, 6, 6, 3), bin: "Shelf A1", from: "store", days: 5 },
  { pic: "varsity-jacket", wear: "top:13", title: "LULA varsity jacket", about: "Dark green with cream sleeves and a big gold L.", kind: "clothes", points: 4800, worth: 80, schools: TEENS, stock: SIZES(2, 3, 3, 1), bin: "Shelf A2", from: "store", days: 3 },
  { pic: "cargo-joggers", wear: "bottom:6", title: "Cargo joggers", about: "Tan, with a pocket that fits a whole phone.", kind: "clothes", points: 2100, worth: 35, schools: TEENS, stock: SIZES(3, 5, 4, 2), bin: "Shelf A3", from: "store", days: 25 },
  { pic: "graphic-tee", title: "Ringed planet tee", about: "A soft black tee with one glowing planet.", kind: "clothes", points: 1200, worth: 20, schools: LITTLE, stock: SIZES(5, 7, 6, 3), bin: "Shelf A4", from: "store", days: 11 },
  { pic: "tech-backpack", title: "Tech backpack", about: "A padded laptop sleeve and a bottle pocket.", kind: "bags", points: 3000, worth: 50, schools: TEENS, stock: 6, bin: "Bin 1", from: "store", days: 16 },
  { pic: "canvas-backpack", wear: "extra:10", title: "Canvas explorer backpack", about: "Brown canvas with buckles. It looks better every year.", kind: "bags", points: 3300, worth: 55, schools: TEENS, stock: 4, bin: "Bin 1", from: "store", days: 28 },
  { pic: "sneaker-backpack", title: "Sneaker backpack", about: "Red and black. Your shoes get their own pocket!", kind: "bags", points: 3000, worth: 50, schools: LITTLE, stock: 5, bin: "Bin 2", from: "store", days: 6 },
  { pic: "quilted-backpack", title: "Quilted mini backpack", about: "Soft lilac, with a tiny pouch on the side.", kind: "bags", points: 2100, worth: 35, schools: LITTLE, stock: 5, bin: "Bin 2", from: "store", days: 12 },
  { pic: "navy-snapback", wear: "extra:8", title: "Navy LULA snapback", about: "Gold stitching and a gold brim.", kind: "hats", points: 1500, worth: 25, schools: TEENS, stock: 10, bin: "Bin 3", from: "store", days: 5 },
  { pic: "two-tone-snapback", title: "Varsity L snapback", about: "Cream and dark green. Goes with the jacket.", kind: "hats", points: 1500, worth: 25, schools: TEENS, stock: 8, bin: "Bin 3", from: "store", days: 3 },
  { pic: "bucket-hat", title: "Denim bucket hat", about: "Washed blue denim that packs flat.", kind: "hats", points: 1200, worth: 20, schools: LITTLE, stock: 7, bin: "Bin 3", from: "store", days: 22 },
  { pic: "beanie", wear: "extra:9", title: "Rust ribbed beanie", about: "Warm, stretchy and hard to lose.", kind: "hats", points: 900, worth: 15, schools: TEENS, stock: 12, bin: "Bin 3", from: "store", days: 40 },
  { pic: "basketball", title: "Basketball", about: "Full size, for inside or out. Already pumped up.", kind: "sports", points: 1500, worth: 25, schools: TEENS, stock: 8, bin: "Bin 4", from: "store", days: 30 },
  { pic: "american-football", title: "Football", about: "Good grip, even with small hands.", kind: "sports", points: 1500, worth: 25, schools: LITTLE, stock: 6, bin: "Bin 4", from: "store", days: 30 },
  { pic: "soccer-ball", title: "Soccer ball", about: "Blue and green, ready for the park.", kind: "sports", points: 1200, worth: 20, schools: LITTLE, stock: 7, bin: "Bin 4", from: "store", days: 13 },
  { pic: "volleyball", title: "Volleyball", about: "Soft cover, so your arms forgive you.", kind: "sports", points: 1200, worth: 20, schools: TEENS, stock: 5, bin: "Bin 4", from: "store", days: 13 },
  { pic: "headphones", wear: "extra:2", title: "Over-ear headphones", about: "For music, movies and tuning everybody out.", kind: "tech", points: 4200, worth: 70, schools: TEENS, stock: 4, bin: "Shelf B1", from: "store", days: 9 },
  { pic: "controller-kit", title: "Clear controller kit", about: "See the insides, and swap the thumb grips.", kind: "tech", points: 3300, worth: 55, schools: TEENS, stock: 4, bin: "Shelf B1", from: "store", days: 1 },
  { pic: "rc-truck", title: "Remote control rock crawler", about: "Big tires, real springs, climbs almost anything.", kind: "tech", points: 3600, worth: 60, schools: LITTLE, stock: 3, bin: "Shelf B2", from: "store", days: 1 },
  { pic: "robot-kit", title: "Build-a-robot kit", about: "Snap it together, then make it roll.", kind: "tech", points: 3000, worth: 50, schools: LITTLE, stock: 5, bin: "Shelf B2", from: "store", days: 1 },
  { pic: "vanilla-lotion-set", title: "Shea vanilla lotion set", about: "Lotion, hand cream and body butter.", kind: "care", points: 1500, worth: 25, schools: TEENS, stock: 6, bin: "Shelf C1", from: "store", days: 7 },
  { pic: "bath-bombs", title: "Six bath bombs", about: "Drop one in and watch it fizz.", kind: "care", points: 1080, worth: 18, schools: LITTLE, stock: 9, bin: "Shelf C1", from: "store", days: 7 },
  { pic: "berry-lotion-set", title: "Berry lotion trio", about: "Strawberry, raspberry and a mix of both.", kind: "care", points: 1080, worth: 18, schools: TEENS, stock: 8, bin: "Shelf C1", from: "store", days: 7 },
  { pic: "spa-kit", title: "Spa basket", about: "A towel, a headband and everything for a slow Sunday.", kind: "care", points: 1800, worth: 30, schools: TEENS, stock: 4, bin: "Shelf C2", from: "store", days: 18 },
  { pic: "v-bucks", title: "Fortnite V-Bucks card, $20", about: "A code for your account. It goes to your grown-up.", kind: "cards", points: 1200, worth: 20, schools: TEENS, stock: 10, from: "store", days: 4, each: 2 },
  { pic: "robux", title: "Roblox gift card, $10", about: "A code for Robux, for you and your grown-up.", kind: "cards", points: 600, worth: 10, schools: LITTLE, stock: 15, from: "store", days: 4, each: 2 },
  { pic: "playstation", title: "PlayStation gift card, $25", about: "For games and add-ons. It goes to your grown-up.", kind: "cards", points: 1500, worth: 25, schools: TEENS, stock: 8, from: "store", days: 4, each: 2 },
  { pic: "xbox", title: "Xbox gift card, $25", about: "For games and add-ons. It goes to your grown-up.", kind: "cards", points: 1500, worth: 25, schools: TEENS, stock: 8, from: "store", days: 4, each: 2 },
  { pic: "doordash", title: "DoorDash gift card, $25", about: "Dinner's on you tonight. Your grown-up orders.", kind: "cards", points: 1500, worth: 25, schools: TEENS, stock: 6, from: "store", days: 15 },
  { pic: "target", title: "Target gift card, $20", about: "Pick your own thing, with your grown-up.", kind: "cards", points: 1200, worth: 20, schools: LITTLE, stock: 10, from: "store", days: 15, each: 2 },
  { pic: "amazon", title: "Amazon gift card, $20", about: "Pick your own thing, with your grown-up.", kind: "cards", points: 1200, worth: 20, schools: TEENS, stock: 10, from: "store", days: 15, each: 2 },
  { pic: "bookstore", title: "Book gift card, $15", about: "One new book, any book you want.", kind: "cards", points: 600, worth: 15, schools: LITTLE, stock: 20, from: "store", days: 6, each: 4 },
  { pic: "movie-for-two", title: "Free movie for two", about: "You and one more person. Any movie your grown-up says yes to.", kind: "tickets", points: 1800, worth: 30, schools: LITTLE, stock: 8, from: "screen", days: 5, each: 2 },
  { pic: "knotts-discount", title: "Knott's Berry Farm discount ticket", about: "Money off one ticket, for a day out with your grown-up.", kind: "tickets", points: 1200, worth: 20, schools: LITTLE, stock: 12, from: "screen", days: 10, each: 4 },
  { pic: "universal-discount", title: "Universal Studios Hollywood discount ticket", about: "Money off one ticket. It goes to your grown-up.", kind: "tickets", points: 1500, worth: 25, schools: TEENS, stock: 12, from: "screen", days: 10, each: 4 },
  { pic: "movie-pass", title: "Free movie pass", about: "One seat, any movie your grown-up says yes to.", kind: "tickets", points: 900, worth: 15, schools: TEENS, stock: 14, from: "screen", days: 5, each: 2 },
];
