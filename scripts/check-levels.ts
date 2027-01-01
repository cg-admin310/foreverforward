// Tries to leak points, levels, stars and gifts. Run with npx tsx scripts/check-levels.ts.
// It drives the real browser store against a stand-in account that follows lula_wallet_save. No network.
import assert from "node:assert/strict";
import { giftsAt, GIFTS, levelOf, levelPoints, levelStart, PAID_TIMES, STAR_BONUS, STAR_PAGE, standing, starsOn, weekOf } from "../lib/lula/level";
import { laDay } from "../lib/lula/day";
import { THINGS } from "../lib/lula/planet";
import { cleanSave, mergeSaves, type LulaSave } from "../lib/lula/save";

const realNow = Date.now;
const noon = Date.parse("2027-01-06T20:00:00Z"); // A Wednesday, noon in Los Angeles.
let serverAt = noon, skew = 0;
Date.now = () => serverAt + skew;
const DAY = 86_400_000;

/** One browser. */
let disk = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => void disk.set(k, v), removeItem: (k: string) => void disk.delete(k) },
  document: { hidden: false, addEventListener() {}, removeEventListener() {} },
});

/** The account, the way saveProgress and lula_wallet_save do it. Its clock is its own. */
interface Row { save: LulaSave; earned: number; spent: number; day: string; dayEarned: number; credits: number }
const accounts = new Map<string, Row>();
const push = (signedIn: string) => async (input: LulaSave, member: string) => {
  if (member !== signedIn) return null;
  const mine = cleanSave(JSON.parse(JSON.stringify(input))), day = laDay(serverAt), had = accounts.get(member);
  const merged = had ? mergeSaves(mine, had.save) : mine;
  const row: Row = had ?? { save: merged, earned: Math.min(1000, merged.earned), spent: 0, day, dayEarned: Math.min(500, merged.earned), credits: 0 };
  if (row.day !== day) [row.day, row.dayEarned] = [day, 0];
  const add = Math.max(0, Math.min(merged.earned - row.earned, 500 - row.dayEarned));
  row.earned += add; row.dayEarned += add; row.spent = Math.max(row.spent, mine.spent);
  const save = cleanSave({ ...merged, earned: row.earned, credits: row.credits, spent: row.spent, held: 0 });
  save.owned = [...new Set([...save.owned, ...giftsAt(levelOf(levelPoints(save)).level)])];
  row.save = save;
  accounts.set(member, row);
  return JSON.parse(JSON.stringify(save)) as LulaSave;
};

async function main() {
  // The store keeps its state in the module, so each device loads its own copy. Newer Node ignores "?device=2" and shares one.
  const file = require.resolve("../lib/lula/progress.ts");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const load = () => { delete require.cache[file]; return require(file) as typeof import("../lib/lula/progress"); };
  assert.notEqual(load().updateLula, load().updateLula, "two devices must not share one copy");
  const device = async () => {
    const mine = new Map<string, string>();
    const m = load();
    const on = <T,>(f: () => T) => { disk = mine; return f(); };
    const enter = (who: string, ask = true) => on(() => m.switchToAccount(who, accounts.get(who)?.save ?? null, push(who), ask));
    const look = () => { let s!: LulaSave; on(() => m.updateLula((x) => (s = x))); return s; };
    const win = (title: string, points = 40, page?: string) => on(() => m.award("math", points, { title, skill: "Adding", page }));
    const sync = async () => { disk = mine; await m.syncNow(); };
    return { m, mine, on, enter, look, win, sync };
  };
  const ok = (what: string) => console.log("ok  ", what);
  const lv = (s: LulaSave) => levelOf(levelPoints(s)).level;

  // The ladder itself.
  for (let p = 0, was = 0; p < 20_000; p += 7) { const { level, into, need } = levelOf(p); assert(level >= was && into >= 0 && into < need && levelStart(level) + into === p); was = level; }
  assert.equal(GIFTS.length, THINGS.length);
  assert.deepEqual([0, 49, 50, 150, 500].map((p) => levelOf(p).level), [1, 1, 2, 3, 5]);
  ok("levels only go up, one step at a time, and every gift has a level");

  // Siblings, a parent and a guest on one tablet.
  const tablet = await device();
  for (const g of ["A", "B", "C", "D"]) tablet.win(g, 60);
  const guest = tablet.look();
  assert(lv(guest) > 1);
  tablet.enter("ana");
  assert.equal(lv(tablet.look()), 1, "earlier play waits for an answer");
  tablet.on(() => tablet.m.takePlay(false));
  await tablet.sync();
  assert.deepEqual([tablet.look().earned, lv(tablet.look()), starsOn(tablet.look().history, laDay(Date.now()))], [100, 1, 0]);
  for (const g of ["E", "F", "G", "H"]) tablet.win(g, 60);
  await tablet.sync();
  const ana = tablet.look();
  assert.equal(ana.earned, 100 + 240 + STAR_BONUS);
  tablet.enter("ben");
  assert.equal(lv(tablet.look()), 1);
  tablet.on(() => tablet.m.takePlay(false));
  await tablet.sync();
  const ben = tablet.look();
  assert.deepEqual([ben.earned, lv(ben), ben.history.length, ben.owned.length], [100, 1, 0, 0]);
  tablet.enter("ana");
  assert.deepEqual([tablet.look().earned, lv(tablet.look())], [ana.earned, lv(ana)]);
  assert.equal(accounts.get("ben")!.earned, 100);
  assert.equal(await push("ben")(tablet.look(), "ana"), null, "one kid's sign-in can't write another kid's save");
  ok("siblings and a guest on one tablet keep their own points, level, stars and gifts");

  // "That was me" counts once.
  const phone = await device();
  for (const g of ["A", "B"]) phone.win(g, 50);
  phone.enter("cam");
  phone.on(() => phone.m.takePlay(true));
  await phone.sync();
  assert.equal(phone.look().earned, 200);
  phone.enter("dee");
  assert.equal(phone.on(() => phone.look().earned), 100);
  await phone.sync();
  assert.equal(accounts.get("dee")?.earned ?? 100, 100);
  ok("earlier play goes to one kid, once");

  // The same thing over and over.
  const farm = await device();
  farm.enter("eli"); await farm.sync();
  for (let i = 0; i < 30; i++) farm.win("Quick game", 60);
  assert.equal(farm.look().earned, 100 + 60 * PAID_TIMES);
  assert.equal(starsOn(farm.look().history, laDay(Date.now())), 1);
  for (let i = 0; i < 30; i++) farm.win(`Game ${i}`, 60);
  await farm.sync();
  assert.equal(farm.look().earned, 500, "the first day stops at 500, gift included");
  assert.equal(accounts.get("eli")!.earned, 500);
  serverAt += DAY;
  for (let i = 0; i < 30; i++) farm.win(`Game ${i}`, 60);
  await farm.sync();
  assert.equal(accounts.get("eli")!.earned, 1000, "every other day stops at 500");
  serverAt -= DAY;
  ok("one game can't be farmed, and a day stops at 500");

  // Stars pay once, even on two devices that were both offline.
  const [one, two] = [await device(), await device()];
  one.enter("fay"); await one.sync(); two.enter("fay");
  for (const g of ["A", "B", "C"]) { one.win(g, 20); two.win(g + "2", 20); }
  for (let i = 0; i < 3; i++) { await one.sync(); await two.sync(); }
  const fay = accounts.get("fay")!.save;
  assert.equal(fay.earned, 100 + 120 + STAR_BONUS);
  assert.equal(fay.history.filter((h) => h.page === STAR_PAGE && h.points).length, 1);
  assert.deepEqual([one.look().earned, two.look().earned], [fay.earned, fay.earned]);
  assert(one.look().owned.includes("world:0") && two.look().owned.filter((o) => o === "world:0").length === 1);
  for (let i = 0; i < 5; i++) await one.sync();
  assert.equal(accounts.get("fay")!.earned, fay.earned, "syncing again adds nothing");
  ok("two devices add up once, and stars pay once a day");

  // A device with its clock pushed forward, day after day.
  const clock = await device();
  clock.enter("gus"); await clock.sync();
  for (let d = 0; d < 12; d++) { skew = d * DAY; for (let i = 0; i < 12; i++) clock.win(`D${d} G${i}`, 60); }
  skew = 0;
  await clock.sync();
  assert.equal(accounts.get("gus")!.earned, 500);
  assert.equal(clock.look().earned, 500);
  assert.equal(lv(clock.look()), levelOf(400).level);
  assert.deepEqual(clock.look().owned.sort(), giftsAt(lv(clock.look())).sort(), "no gift above the real level");
  ok("changing the clock doesn't buy a level or a gift");

  // A made-up save.
  const fake = await push("gus")(cleanSave({ ...clock.look(), earned: 9_000_000, credits: 9_000_000 }), "gus");
  assert.equal(lv(fake!), levelOf(400).level);
  ok("a made-up total is turned down by the account");

  // Spending never lowers a level, and help from an educator raises it.
  const shop = await device();
  shop.enter("hal"); await shop.sync();
  for (const g of ["A", "B", "C"]) shop.win(g, 50);
  const before = lv(shop.look());
  assert(shop.on(() => shop.m.pay(200)));
  await shop.sync();
  assert.equal(lv(shop.look()), before);
  accounts.get("hal")!.credits = 250;
  await shop.sync();
  assert.equal(levelPoints(shop.look()), 150 + STAR_BONUS + 250);
  ok("spending keeps the level, and tutoring, classes and reports raise it");

  // The next day.
  serverAt += DAY;
  assert.equal(starsOn(shop.look().history, laDay(Date.now())), 0);
  const level = lv(shop.look());
  serverAt += 20 * DAY;
  assert.equal(lv(shop.look()), level, "weeks away take nothing");
  shop.win("A", 50); await shop.sync();
  assert.equal(starsOn(shop.look().history, laDay(Date.now())), 1);
  assert(accounts.get("hal")!.dayEarned === 50);
  ok("stars start over at midnight, and time away takes nothing");

  // The week, over a Saturday and a clock change. Recreation never counts.
  const row = (at: string, mode = "") => ({ id: crypto.randomUUID(), at: Date.parse(at), subject: "math" as const, points: 1, title: at, skill: mode === "Arcade" ? "Recreation" : "Adding", mode });
  const week = weekOf([row("2027-03-14T08:30:00Z"), row("2027-03-15T06:30:00Z"), row("2027-03-16T20:00:00Z", "Arcade"), row("2027-03-14T07:30:00Z")], "2027-03-17");
  assert.deepEqual(week, { now: 3, on: [true, false, false, false, false, false, false] });
  assert.equal(standing({ earned: 100, credits: 0, history: [] }, "2027-03-17").stars, 0);
  ok("weeks follow Los Angeles days, and arcade games never light a star");
  Date.now = realNow;
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
