import "server-only";
// The pretend stockroom for test mode (see mode.ts). It follows the same rules
// as the database functions in migrations 039 and 045, and forgets everything
// when the server stops.

import { randomUUID } from "node:crypto";
import type { FamilyRewards } from "@/lib/actions/lula-rewards";
import type { DeskOrder, DeskPartner, DeskReward, RewardDesk } from "@/lib/actions/lula-reward-desk";
import { kindArt, type CanAsk, type How, type Kind, type Offer, type OfferIn, type OrderStatus, type Reward } from "../rewards";
import { inSide, type School, type Side } from "../school";
import type { TutorPost } from "../tutors";
import { SAMPLE_REWARDS } from "./rewards";

export const SAMPLE_KID = "00000000-0000-4000-8000-000000000002";
type Shelf = Omit<DeskReward, "aside" | "out"> & { at: string };
type Held = Omit<DeskOrder, "earned" | "kid" | "school"> & { reward: string };
interface Store {
  rewards: Shelf[];
  partners: Omit<DeskPartner, "given">[];
  orders: Held[];
  offers: Offer[];
  moves: { id: string; reward: string; size: string; qty: number; why: string; partner: string | null; note: string; at: string }[];
  codes: { reward: string; code: string; used: boolean }[];
  number: number;
  /** Posts sent from the feed in test mode. */
  posts: TutorPost[];
}
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function fresh(): Store {
  const from = { store: id(50), shoes: id(51), screen: id(52) };
  const rewards = SAMPLE_REWARDS.map((r, i): Shelf => {
    const digital = !r.bin;
    return { id: id(100 + i), title: r.title, about: r.about, kind: r.kind, points: r.points, schools: r.schools, partner_id: from[r.from], wear: r.wear ?? "", per_kid: r.each ?? 1, ships: !digital, pickup: !digital, digital, status: "open", stock: (typeof r.stock === "number" ? [["", r.stock] as const] : r.stock).map(([size, qty]) => ({ size, qty })), low_at: 3, bin: r.bin ?? "", value_cents: r.worth * 100, at: ago(r.days), photo: `/images/lula/rewards/sample/${r.pic}.webp` };
  });
  const ball = rewards.find((r) => r.title === "Basketball")!;
  const partner = (n: number, name: string, stage: DeskPartner["stage"]) => ({ id: id(n), name, contact: "Test contact", email: "", stage, note: "Pretend, for testing.", show_name: true });
  return {
    rewards,
    partners: [partner(50, "Test Neighborhood Store", "yes"), partner(51, "Test Shoe Shop", "yes"), partner(52, "Test Movie House", "yes")],
    orders: [
      { id: id(70), wear: "", reward: ball.id, number: 101, title: ball.title, size: "", points: 0, status: "yes", how: "ship", note: "", ship_to: "Test Family\n123 Example Street\nLos Angeles, CA 90000", at: ago(1) },
    ],
    offers: [
      {
        id: id(80), number: 1, org: "Test Sporting Goods", contact: "Test contact", email: "test@example.com", phone: "", website: "", how: "dropoff", ready: "Any weekday", note: "Pretend offer, for testing.", show_name: true, status: "new", staff_note: "", at: ago(0.3),
        items: [{ id: id(81), title: "Soccer balls", kind: "sports", qty: 20, sizes: "", condition: "new", value_cents: 2000, got: 0 }, { id: id(82), title: "Running shoes", kind: "shoes", qty: 12, sizes: "4 each in 6, 7 and 8", condition: "new", value_cents: 7000, got: 0 }],
      },
    ],
    moves: rewards.filter((r) => r.stock.some((s) => s.qty)).map((r, i) => ({ id: id(300 + i), reward: r.id, size: "", qty: r.stock.reduce((n, s) => n + s.qty, 0), why: "donated", partner: r.partner_id, note: "Pretend stock", at: r.at })),
    // One pretend code for every digital thing on the shelf.
    codes: rewards.flatMap((r, n) => (r.digital ? Array.from({ length: r.stock[0].qty }, (_, i) => ({ reward: r.id, code: `TEST-${SAMPLE_REWARDS[n].pic.toUpperCase()}-${i + 1}`, used: false })) : [])),
    number: 101,
    posts: [],
  };
}
const kept = globalThis as unknown as { lulaSample?: Store };
const db = () => (kept.lulaSample ??= fresh());
export const sampleReset = () => void (kept.lulaSample = fresh());

const left = (r: Shelf) => r.stock.reduce((n, s) => n + s.qty, 0);
const now = () => new Date().toISOString();
const clean = ({ reward, ship_to: _s, number: _n, ...o }: Held) => ({ ...o, of: reward });

/* The kid */

export function sampleShelves(school: School | Side): Reward[] {
  const s = db();
  return s.rewards
    .filter((r) => r.status === "open" && left(r) > 0 && (school === "teen" || school === "little" ? inSide(r.schools, school) : r.schools.includes(school)))
    .sort((a, b) => a.points - b.points)
    .map((r) => {
      const p = s.partners.find((x) => x.id === r.partner_id);
      return { id: r.id, title: r.title, about: r.about, kind: r.kind, points: r.points, schools: r.schools, wear: r.wear, digital: r.digital, ships: r.ships, pickup: r.pickup, each: r.per_kid, at: r.at, photo: r.photo, from: p?.show_name ? p.name : null, sizes: r.stock.filter((x) => x.qty > 0).map((x) => x.size), left: left(r) };
    });
}
const mine = () => db().orders.filter((o) => o.points > 0);
export const sampleMine = () => ({ orders: mine().map((o) => ({ ...clean(o), note: o.how === "digital" ? "" : o.note })), credits: [], canAsk: "yes" as CanAsk, held: mine().filter((o) => o.status !== "no").reduce((n, o) => n + o.points, 0) });
export function sampleAsk(rid: string, size: string, how: How | null): "ok" | "gone" | "limit" {
  const s = db();
  const r = s.rewards.find((x) => x.id === rid && x.status === "open");
  if (!r) return "gone";
  if (mine().filter((o) => o.reward === rid && o.status !== "no").length >= r.per_kid) return "limit";
  const spot = r.stock.find((x) => x.size === size && x.qty > 0);
  if (!spot) return "gone";
  spot.qty--;
  s.orders.unshift({ id: randomUUID(), wear: r.wear, reward: rid, number: ++s.number, title: r.title, size, points: r.points, status: "asked", how: r.digital ? null : how, note: "", ship_to: "", at: now() });
  return "ok";
}
const change = (oid: string, from: OrderStatus[], to: Partial<Held>) => {
  const o = db().orders.find((x) => x.id === oid && from.includes(x.status));
  if (o) Object.assign(o, to);
  return o ?? null;
};
export function sampleCancel(oid: string, from: OrderStatus[]): boolean {
  const o = change(oid, from, { status: "no", ship_to: "" });
  if (!o) return false;
  const r = db().rewards.find((x) => x.id === o.reward)!;
  const spot = r.stock.find((x) => x.size === o.size);
  if (spot) spot.qty++;
  else r.stock.push({ size: o.size, qty: 1 });
  return true;
}

/* Educators' posts */

export const samplePosts = () => db().posts;
export const sampleAddPost = (p: Omit<TutorPost, "id" | "status" | "created_at">) => void db().posts.unshift({ ...p, id: randomUUID(), status: "review", created_at: now() });
export function sampleReviewPost(pid: string, status: "approved" | "removed") {
  const p = db().posts.find((x) => x.id === pid);
  if (p) p.status = status;
}

/* The parent */

export function sampleFamily(): FamilyRewards {
  const s = db();
  return {
    orders: mine().map((o) => {
      const r = s.rewards.find((x) => x.id === o.reward)!;
      return { ...clean(o), kid: SAMPLE_KID, ships: r.ships, pickup: r.pickup, digital: r.digital };
    }),
    reports: [],
    points: {},
  };
}
export function sampleAnswer(oid: string, how: How | "no", to: string): boolean {
  if (how === "no") return sampleCancel(oid, ["asked"]);
  const o = change(oid, ["asked"], { status: "yes", how, ship_to: how === "ship" ? to : "" });
  if (!o) return false;
  const c = how === "digital" ? db().codes.find((x) => x.reward === o.reward && !x.used) : null;
  if (c) {
    c.used = true;
    Object.assign(o, { status: "done", note: c.code });
  }
  return true;
}

/* Staff */

export function sampleDesk(): RewardDesk {
  const s = db();
  return {
    ready: true,
    orders: s.orders.map(({ reward: _r, ...o }) => ({ ...o, kid: "Test kid", school: "middle", earned: o.points ? [{ from: "self", points: o.points }] : [] })),
    rewards: s.rewards.map(({ at: _at, ...r }) => {
      const of = s.orders.filter((o) => o.reward === r.id && o.status !== "no");
      const aside = of.filter((o) => o.status === "asked" || o.status === "yes").length;
      return { ...r, photo: r.photo ?? kindArt(r.kind), aside, out: of.length - aside };
    }),
    partners: s.partners.map((p) => ({ ...p, given: s.moves.filter((m) => m.partner === p.id && m.why === "donated").reduce((n, m) => n + m.qty, 0) })),
    offers: s.offers,
    reports: [],
    moves: s.moves.slice(0, 30).map((m) => ({ ...m, title: s.rewards.find((r) => r.id === m.reward)?.title ?? "", partner: s.partners.find((p) => p.id === m.partner)?.name ?? null })),
  };
}
export function sampleSavePartner({ id: pid, ...d }: Omit<DeskPartner, "id" | "given"> & { id: string | null }) {
  const p = db().partners.find((x) => x.id === pid);
  if (p) Object.assign(p, d);
  else db().partners.push({ id: randomUUID(), ...d });
}
export function sampleSaveReward({ id: rid, ...d }: Omit<Shelf, "id" | "stock" | "at" | "photo"> & { id: string | null }): string {
  const r = db().rewards.find((x) => x.id === rid);
  if (r) return Object.assign(r, d).id;
  const made = { ...d, id: randomUUID(), stock: [], at: now(), photo: null };
  db().rewards.unshift(made);
  return made.id;
}
export function sampleMove(rid: string, size: string, qty: number, why: string, partner: string | null, note: string): boolean {
  const s = db();
  const r = s.rewards.find((x) => x.id === rid);
  if (!r) return false;
  const spot = r.stock.find((x) => x.size === size);
  if ((spot?.qty ?? 0) + qty < 0) return false;
  if (spot) spot.qty += qty;
  else r.stock.push({ size, qty });
  s.moves.unshift({ id: randomUUID(), reward: rid, size, qty, why, partner, note, at: now() });
  return true;
}
export function sampleSend(oid: string, note: string): boolean {
  const digital = db().orders.find((o) => o.id === oid)?.how === "digital";
  return !!change(oid, ["yes"], { status: digital ? "done" : "sent", note });
}
export const sampleFinish = (oid: string) => !!change(oid, ["sent"], { status: "done", ship_to: "" });
export function sampleAddCodes(rid: string, codes: string[], why: string, partner: string | null, note: string): number {
  const s = db();
  if (!s.rewards.find((r) => r.id === rid)?.digital) return 0;
  const add = codes.filter((c) => !s.codes.some((x) => x.reward === rid && x.code === c));
  s.codes.push(...add.map((code) => ({ reward: rid, code, used: false })));
  if (add.length) sampleMove(rid, "", add.length, why, partner, note);
  return add.length;
}

/* Gifts */

export function sampleOffer(o: OfferIn) {
  const s = db();
  s.offers.unshift({ ...o, id: randomUUID(), number: s.offers.length + 1, status: "new", staff_note: "", at: now(), items: o.items.map((i) => ({ ...i, id: randomUUID(), got: 0 })) });
}
export function sampleAnswerOffer(oid: string, answer: "talking" | "yes" | "in" | "no", note: string): boolean {
  const s = db();
  const o = s.offers.find((x) => x.id === oid && (answer === "in" ? x.status === "yes" : x.status === "new" || x.status === "talking"));
  if (!o) return false;
  Object.assign(o, { status: answer, staff_note: note });
  if (answer === "yes" && !s.partners.some((p) => p.name.toLowerCase() === o.org.toLowerCase())) s.partners.push({ id: randomUUID(), name: o.org, contact: o.contact, email: o.email, stage: "yes", note: "", show_name: o.show_name });
  return true;
}
export function sampleTakeIn(d: { item: string; reward: string | null; points: number; schools: School[]; open: boolean; bin: string; counts: { size: string; qty: number }[]; codes: string[] }): number {
  const s = db();
  const o = s.offers.find((x) => (x.status === "yes" || x.status === "in") && x.items.some((i) => i.id === d.item));
  const item = o?.items.find((i) => i.id === d.item);
  if (!o || !item) return 0;
  const digital = o.how === "digital";
  if (digital !== d.codes.length > 0) return 0;
  const partner = s.partners.find((p) => p.name.toLowerCase() === o.org.toLowerCase())?.id ?? null;
  const rid = d.reward ?? sampleSaveReward({ id: null, title: item.title, about: "", kind: item.kind, points: d.points, schools: d.schools, partner_id: partner, wear: "", per_kid: 1, ships: !digital, pickup: !digital, digital, status: d.open ? "open" : "draft", low_at: 3, bin: d.bin, value_cents: item.value_cents });
  let n = 0;
  if (digital) n = sampleAddCodes(rid, d.codes, "donated", partner, `Gift ${o.number}`);
  else for (const c of d.counts) if (sampleMove(rid, c.size, c.qty, "donated", partner, `Gift ${o.number}`)) n += c.qty;
  item.got += n;
  if (o.items.every((i) => i.got >= i.qty)) o.status = "in";
  return n;
}
