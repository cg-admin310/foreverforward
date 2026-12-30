"use server";

// Staff: partners who donate, what's on the shelves, orders to pack, and book
// reports to read.

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { offerAccepted, rewardSent } from "@/lib/email/lula";
import { deliver } from "@/lib/email/notify";
import { logActivity } from "@/lib/lula/activity";
import { looksLike } from "@/lib/lula/media-check";
import { parentOf } from "@/lib/lula/parents";
import { photoLinks } from "@/lib/lula/reward-shelf";
import { KINDS, OFFER_HOW, REPORT_REPLIES, STAGES, type BookReport, type Kind, type Offer, type Order, type Stage } from "@/lib/lula/rewards";
import { SAMPLE } from "@/lib/lula/sample/mode";
import * as sample from "@/lib/lula/sample/store";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { SCHOOLS, type School } from "@/lib/lula/school";
import { MAX_PHOTO, PHOTO_TYPES } from "@/lib/lula/tutor-style";
import { MEDIA } from "@/lib/lula/tutors";
import type { CREDIT_NAMES } from "@/lib/lula/wallet";
import { createAdminClient } from "@/lib/supabase/admin";

type Result<T = null> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: null };
const AGAIN = "That didn't save. Try again.";
const STAFF = "Only Forever Forward staff can do that.";
const refresh = () => {
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula", "layout");
};
const isId = (id: unknown) => z.uuid().safeParse(id).success;

export interface DeskReward {
  id: string;
  title: string;
  about: string;
  kind: Kind;
  points: number;
  schools: School[];
  partner_id: string | null;
  wear: string;
  photo: string | null;
  per_kid: number;
  ships: boolean;
  pickup: boolean;
  digital: boolean;
  status: "draft" | "open" | "closed";
  /** Free for kids to ask for, by size. What's set aside is already taken off. */
  stock: { size: string; qty: number }[];
  /** Still here, but promised to a kid. */
  aside: number;
  /** Shipped, picked up or emailed so far. */
  out: number;
  low_at: number;
  bin: string;
  value_cents: number;
}
export interface DeskPartner {
  id: string;
  name: string;
  contact: string;
  email: string;
  stage: Stage;
  note: string;
  show_name: boolean;
  given: number;
}
export interface DeskOrder extends Order {
  number: number;
  kid: string;
  school: School;
  ship_to: string;
  /** Where the kid's points came from, so a big order can be checked. */
  earned: { from: "self" | keyof typeof CREDIT_NAMES; points: number }[];
}
export interface RewardDesk {
  ready: boolean;
  orders: DeskOrder[];
  rewards: DeskReward[];
  partners: DeskPartner[];
  reports: (BookReport & { kid: string; school: School })[];
  offers: Offer[];
  moves: { id: string; title: string; size: string; qty: number; why: string; partner: string | null; note: string; at: string }[];
}
const first = (n: string | null | undefined) => n?.trim().split(/\s+/)[0] || "A kid";

export async function loadRewardDesk(): Promise<RewardDesk | null> {
  if (!(await getLulaReviewer())) return null;
  if (SAMPLE) return sample.sampleDesk();
  const db = createAdminClient();
  const [orders, rewards, partners, reports, moves, offers, counts] = await Promise.all([
    db.from("lula_orders").select("id, number, title, size, points, status, how, note, ship_to, at:asked_at, kid_id, kid:lula_kids!inner(school, member:members!inner(full_name))").order("asked_at", { ascending: false }).limit(200),
    db.from("lula_rewards").select("id, title, about, kind, points, schools, partner_id, wear, photo_path, per_kid, ships, pickup, digital, low_at, bin, value_cents, status, stock:lula_stock(size, qty)").order("created_at", { ascending: false }).limit(300),
    db.from("lula_partners").select("id, name, contact, email, stage, note, show_name").order("name"),
    db.from("lula_book_reports").select("id, book, author, about, moment, think, status, reply, at:created_at, kid:lula_kids!inner(school, member:members!inner(full_name))").eq("status", "review").order("created_at").limit(100),
    db.from("lula_stock_moves").select("id, size, qty, why, note, at:created_at, partner_id, reward:lula_rewards!inner(title)").order("created_at", { ascending: false }).limit(500),
    db.from("lula_offers").select("id, number, org, contact, email, phone, website, how, ready, note, show_name, status, staff_note, at:created_at, items:lula_offer_items(id, title, kind, qty, sizes, condition, value_cents, got)").order("created_at", { ascending: false }).limit(200),
    db.from("lula_orders").select("reward_id, status").neq("status", "no").limit(20_000),
  ]);
  const tally = new Map<string, { aside: number; out: number }>();
  for (const o of counts.data ?? []) {
    const t = tally.get(o.reward_id) ?? { aside: 0, out: 0 };
    t[o.status === "asked" || o.status === "yes" ? "aside" : "out"]++;
    tally.set(o.reward_id, t);
  }
  type KidRow = { school: School; member: { full_name: string | null } };
  const kids = [...new Set((orders.data ?? []).filter((o) => o.status === "asked" || o.status === "yes").map((o) => o.kid_id as string))];
  const [wallets, credits, links] = await Promise.all([
    kids.length ? db.from("lula_wallets").select("member_id, earned").in("member_id", kids) : null,
    kids.length ? db.from("lula_credits").select("member_id, kind, points").in("member_id", kids).limit(5000) : null,
    photoLinks((rewards.data ?? []).map((r) => r.photo_path)),
  ]);
  const names = new Map((partners.data ?? []).map((p) => [p.id as string, p.name as string]));
  return {
    ready: !rewards.error,
    orders: (orders.data ?? []).map((o) => {
      const { kid, kid_id, ...rest } = o;
      const k = kid as unknown as KidRow;
      const sums = new Map<string, number>([["self", wallets?.data?.find((w) => w.member_id === kid_id)?.earned ?? 0]]);
      for (const c of credits?.data ?? []) if (c.member_id === kid_id) sums.set(c.kind, (sums.get(c.kind) ?? 0) + c.points);
      return { ...(rest as unknown as Order & { number: number; ship_to: string }), kid: first(k.member.full_name), school: k.school, earned: [...sums].filter(([, n]) => n > 0).map(([from, points]) => ({ from: from as DeskOrder["earned"][number]["from"], points })) };
    }),
    rewards: (rewards.data ?? []).map(({ photo_path, ...r }) => ({ ...(r as unknown as DeskReward), ...(tally.get(r.id) ?? { aside: 0, out: 0 }), photo: links.get(photo_path ?? "") ?? null })),
    partners: (partners.data ?? []).map((p) => ({ ...(p as Omit<DeskPartner, "given">), given: (moves.data ?? []).filter((m) => m.partner_id === p.id && m.why === "donated").reduce((n, m) => n + m.qty, 0) })),
    offers: (offers.data ?? []) as unknown as Offer[],
    reports: (reports.data ?? []).map(({ kid, ...r }) => ({ ...(r as unknown as BookReport), kid: first((kid as unknown as KidRow).member.full_name), school: (kid as unknown as KidRow).school })),
    moves: (moves.data ?? []).slice(0, 30).map((m) => ({ id: m.id, title: (m.reward as unknown as { title: string }).title, size: m.size, qty: m.qty, why: m.why, partner: names.get(m.partner_id ?? "") ?? null, note: m.note, at: m.at as unknown as string })),
  };
}

const text = (max: number) => z.string().trim().max(max);
const Partner = z.object({ id: z.uuid().nullable(), name: text(120).min(2, "Add their name."), contact: text(120), email: z.union([z.literal(""), z.email("Check the email address.")]), stage: z.enum(Object.keys(STAGES) as [Stage, ...Stage[]]), note: text(1000), show_name: z.boolean() });
export async function savePartner(input: unknown): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const r = Partner.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  if (SAMPLE) {
    sample.sampleSavePartner(r.data);
    refresh();
    return ok;
  }
  const { id, ...d } = r.data;
  const t = createAdminClient().from("lula_partners");
  const { error } = id ? await t.update(d).eq("id", id) : await t.insert(d);
  refresh();
  return error ? no(AGAIN) : ok;
}

const RewardIn = z
  .object({
    id: z.uuid().nullable(),
    title: text(80).min(2, "Give it a name."),
    about: text(400),
    kind: z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]),
    points: z.number().int().min(1, "Set how many points it takes.").max(100_000),
    schools: z.array(z.enum(SCHOOLS.map((s) => s.id) as [School, ...School[]])).min(1, "Pick at least one school."),
    partner_id: z.uuid().nullable(),
    wear: z.string().regex(/^$|^(top|bottom|shoes|extra):\d{1,2}$/),
    per_kid: z.number().int().min(1).max(20),
    ships: z.boolean(),
    pickup: z.boolean(),
    digital: z.boolean(),
    low_at: z.number().int().min(0).max(1000),
    bin: text(40),
    value_cents: z.number().int().min(0).max(100_000_00),
    status: z.enum(["draft", "open", "closed"]),
  })
  .refine((d) => (d.digital ? !d.ships && !d.pickup : d.ships || d.pickup), "Say how kids can get it: shipped, at an event, or both. Digital things are emailed.");
export async function saveReward(input: unknown): Promise<Result<string>> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const r = RewardIn.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  if (SAMPLE) {
    const saved = sample.sampleSaveReward(r.data);
    refresh();
    return { success: true, data: saved };
  }
  const { id, ...d } = r.data;
  const t = createAdminClient().from("lula_rewards");
  const { data, error } = await (id ? t.update(d).eq("id", id) : t.insert(d)).select("id").maybeSingle();
  refresh();
  return error || !data ? no(AGAIN) : { success: true, data: data.id as string };
}
export async function startRewardPhoto(reward: string, type: string): Promise<Result<{ path: string; url: string }>> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (SAMPLE) return no("Photos need the real database. Test mode uses drawings.");
  const ext = PHOTO_TYPES[type];
  if (!isId(reward) || !ext) return no("Use a JPG, PNG or WebP photo.");
  const path = `rewards/${reward}/${randomUUID()}.${ext}`;
  const { data } = await createAdminClient().storage.from(MEDIA).createSignedUploadUrl(path);
  return data ? { success: true, data: { path, url: data.signedUrl } } : no("Uploads aren't on yet.");
}
export async function finishRewardPhoto(reward: string, path: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (!isId(reward) || typeof path !== "string" || !path.startsWith(`rewards/${reward}/`) || path.includes("..")) return no("That photo didn't upload.");
  const db = createAdminClient();
  if (!(await looksLike(path, "photo", MAX_PHOTO))) {
    await db.storage.from(MEDIA).remove([path]);
    return no("That file isn't a photo we can use. Try a JPG or PNG under 5 MB.");
  }
  const { data: old } = await db.from("lula_rewards").select("photo_path").eq("id", reward).maybeSingle();
  const { error } = await db.from("lula_rewards").update({ photo_path: path }).eq("id", reward);
  if (error) return no(AGAIN);
  if (old?.photo_path) await db.storage.from(MEDIA).remove([old.photo_path]);
  refresh();
  return ok;
}

const Move = z.object({ reward: z.uuid(), size: text(12), qty: z.number().int().min(-10_000).max(10_000).refine((n) => n !== 0, "Say how many."), why: z.enum(["donated", "bought", "count", "damaged"]), partner: z.uuid().nullable(), note: text(300) });
export async function moveStock(input: unknown): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const r = Move.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  const m = r.data;
  if (m.why === "damaged" ? m.qty > 0 : m.qty < 0 && m.why !== "count") return no(m.why === "damaged" ? "Use a minus number for things that are damaged or lost." : "To take some off the shelf, pick \"Fix the count\" or \"Damaged or lost\".");
  if (SAMPLE) {
    const done = sample.sampleMove(m.reward, m.size, m.qty, m.why, m.partner, m.note);
    refresh();
    return done ? ok : no("There aren't that many on the shelf.");
  }
  const { data, error } = await createAdminClient().rpc("lula_move_stock", { p_reward: m.reward, p_size: m.size, p_qty: m.qty, p_why: m.why, p_partner: m.partner, p_note: m.note, p_by: staff.id });
  refresh();
  return error ? no(AGAIN) : data ? ok : no("There aren't that many on the shelf.");
}

/** Packed and shipped, or ready at an event. `note` goes to the parent: tracking, or where and when. */
export async function sendOrder(id: string, note: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const n = text(300).safeParse(note);
  if (!isId(id) || !n.success) return no(AGAIN);
  if (SAMPLE) {
    const done = sample.sampleSend(id, n.data);
    refresh();
    return done ? ok : no(AGAIN);
  }
  const db = createAdminClient();
  const { data: was } = await db.from("lula_orders").select("how").eq("id", id).maybeSingle();
  const now = new Date().toISOString();
  // A digital one has arrived the moment it's emailed.
  const digital = was?.how === "digital";
  if (digital && n.data.length < 3) return no("Paste the ticket or code first.");
  const { data, error } = await db.from("lula_orders").update({ status: digital ? "done" : "sent", note: n.data, sent_at: now, ...(digital && { ended_at: now }) }).eq("id", id).eq("status", "yes").select("title, how, kid_id").maybeSingle();
  if (error || !data) return no(AGAIN);
  after(async () => {
    const p = await parentOf(data.kid_id);
    await Promise.all([p && deliver(p.email, rewardSent({ ...p, title: data.title, how: data.how, note: n.data }), { tag: "lula-reward-sent" }), logActivity(data.kid_id, [{ kind: "play", line: data.how === "digital" ? `A reward was emailed to you: ${data.title}` : data.how === "ship" ? `A reward shipped: ${data.title}` : `A reward is ready to pick up: ${data.title}` }])]);
  });
  refresh();
  return ok;
}
/** They have it. The address is erased here. */
export async function finishOrder(id: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (!isId(id)) return no(AGAIN);
  if (SAMPLE) {
    const done = sample.sampleFinish(id);
    refresh();
    return done ? ok : no(AGAIN);
  }
  const { data, error } = await createAdminClient().from("lula_orders").update({ status: "done", ship_to: "", ended_at: new Date().toISOString() }).eq("id", id).eq("status", "sent").select("id").maybeSingle();
  refresh();
  return error || !data ? no(AGAIN) : ok;
}
export async function cancelOrder(id: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (!isId(id)) return no(AGAIN);
  if (SAMPLE) {
    const done = sample.sampleCancel(id, ["asked", "yes"]);
    refresh();
    return done ? ok : no(AGAIN);
  }
  const { data, error } = await createAdminClient().rpc("lula_cancel_order", { p_order: id, p_from: ["asked", "yes"] });
  refresh();
  return error || !data ? no(AGAIN) : ok;
}

/** Movie tickets and discount codes, one to a line. */
const codeList = (s: string) => [...new Set(s.split(/\r?\n/).map((c) => c.trim()).filter((c) => c.length >= 3 && c.length <= 300))].slice(0, 1000);
const Codes = z.object({ reward: z.uuid(), codes: z.string().max(200_000), why: z.enum(["donated", "bought"]), partner: z.uuid().nullable(), note: text(300) });
export async function addCodes(input: unknown): Promise<Result<number>> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const r = Codes.safeParse(input);
  if (!r.success) return no(AGAIN);
  const codes = codeList(r.data.codes);
  if (!codes.length) return no("Paste at least one code, each on its own line.");
  if (SAMPLE) {
    const n = sample.sampleAddCodes(r.data.reward, codes, r.data.why, r.data.partner, r.data.note);
    refresh();
    return n ? { success: true, data: n } : no("We already have all of those.");
  }
  const { data, error } = await createAdminClient().rpc("lula_add_codes", { p_reward: r.data.reward, p_codes: codes, p_why: r.data.why, p_partner: r.data.partner, p_note: r.data.note, p_by: staff.id });
  refresh();
  return error ? no(AGAIN) : data ? { success: true, data: data as number } : no("We already have all of those.");
}

/* Products a company offered */

export async function answerOffer(id: string, answer: "talking" | "yes" | "in" | "no", note: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const n = text(1000).safeParse(note);
  if (!isId(id) || !n.success || !["talking", "yes", "in", "no"].includes(answer)) return no(AGAIN);
  if (SAMPLE) {
    const done = sample.sampleAnswerOffer(id, answer, n.data);
    refresh();
    return done ? ok : no(AGAIN);
  }
  const db = createAdminClient();
  if (answer === "yes") {
    const { data, error } = await db.rpc("lula_accept_offer", { p_offer: id });
    if (error || !data) return no(AGAIN);
    const { data: o } = await db.from("lula_offers").update({ staff_note: n.data }).eq("id", id).select("org, contact, email, how").maybeSingle();
    if (o) after(() => deliver(o.email, offerAccepted({ contact: o.contact, org: o.org, how: OFFER_HOW[o.how as keyof typeof OFFER_HOW].toLowerCase() }), { tag: "lula-offer-yes" }));
  } else {
    const { data, error } = await db.from("lula_offers").update({ status: answer, staff_note: n.data, updated_at: new Date().toISOString() }).eq("id", id).in("status", answer === "in" ? ["yes"] : ["new", "talking"]).select("id").maybeSingle();
    if (error || !data) return no(AGAIN);
  }
  refresh();
  return ok;
}

const TakeIn = z.object({
  item: z.uuid(),
  /** Add to something already on the shelf, or null to put up something new. */
  reward: z.uuid().nullable(),
  points: z.number().int().min(1, "Set how many points it takes.").max(100_000),
  schools: z.array(z.enum(SCHOOLS.map((s) => s.id) as [School, ...School[]])).min(1, "Pick at least one school."),
  open: z.boolean(),
  bin: text(40),
  counts: z.array(z.object({ size: text(12), qty: z.number().int().min(1).max(10_000) })).max(40),
  codes: z.string().max(200_000),
});
/** A box came in: count it, put it on the shelf, and tick it off what was offered. */
export async function takeIn(input: unknown): Promise<Result<number>> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const r = TakeIn.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  const d = r.data;
  const codes = codeList(d.codes);
  if (!codes.length && !d.counts.length) return no("Count at least one.");
  if (SAMPLE) {
    const n = sample.sampleTakeIn({ ...d, codes });
    refresh();
    return n ? { success: true, data: n } : no(AGAIN);
  }
  const db = createAdminClient();
  const { data: item } = await db.from("lula_offer_items").select("title, kind, value_cents, offer:lula_offers!inner(how, status, partner_id)").eq("id", d.item).maybeSingle();
  const offer = item?.offer as unknown as { how: string; status: string; partner_id: string | null } | undefined;
  if (!item || !offer || !["yes", "in"].includes(offer.status)) return no("Say yes to the offer first.");
  const digital = offer.how === "digital";
  if (digital !== codes.length > 0) return no(digital ? "Paste the tickets or codes, one to a line." : "Count what's in the box.");
  let reward = d.reward;
  if (reward) {
    const { data: there } = await db.from("lula_rewards").select("digital").eq("id", reward).maybeSingle();
    if (!there || there.digital !== digital) return no("Pick a reward that goes out the same way.");
  } else {
    const { data: made } = await db.from("lula_rewards").insert({ title: item.title, kind: item.kind, points: d.points, schools: d.schools, partner_id: offer.partner_id, bin: d.bin, value_cents: item.value_cents, digital, ships: !digital, pickup: !digital, status: d.open ? "open" : "draft" }).select("id").maybeSingle();
    if (!made) return no(AGAIN);
    reward = made.id as string;
  }
  const { data: n, error } = await db.rpc("lula_take_in", { p_item: d.item, p_reward: reward, p_counts: d.counts, p_codes: codes, p_by: staff.id });
  if (error || !n) {
    // Nothing was counted, so don't leave an empty reward behind.
    if (!d.reward) await db.from("lula_rewards").delete().eq("id", reward);
    return no(codes.length && !error ? "We already have all of those." : AGAIN);
  }
  refresh();
  return { success: true, data: n as number };
}

export async function answerReport(id: string, reply: number): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const set = REPORT_REPLIES[reply];
  if (!isId(id) || !set) return no(AGAIN);
  if (SAMPLE) return no("There are no pretend book reports.");
  const db = createAdminClient();
  const { data, error } = await db.from("lula_book_reports").update({ status: set.ok ? "approved" : "again", reply, checked_by: staff.id, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "review").select("kid_id, book").maybeSingle();
  if (error || !data) return no(AGAIN);
  if (set.ok) await db.rpc("lula_credit_sync", { p_member: data.kid_id });
  after(() => logActivity(data.kid_id, [{ kind: "learn", line: set.ok ? `Got a book report approved: ${data.book}` : `Has a book report to fix: ${data.book}` }]));
  refresh();
  return ok;
}
