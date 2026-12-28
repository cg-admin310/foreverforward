"use server";

// Staff: partners who donate, what's on the shelves, orders to pack, and book
// reports to read.

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { rewardSent } from "@/lib/email/lula";
import { deliver } from "@/lib/email/notify";
import { logActivity } from "@/lib/lula/activity";
import { looksLike } from "@/lib/lula/media-check";
import { parentOf } from "@/lib/lula/parents";
import { photoLinks } from "@/lib/lula/reward-shelf";
import { KINDS, REPORT_REPLIES, STAGES, type BookReport, type Kind, type Order, type Stage } from "@/lib/lula/rewards";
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
  status: "draft" | "open" | "closed";
  stock: { size: string; qty: number }[];
}
export interface DeskPartner {
  id: string;
  name: string;
  contact: string;
  email: string;
  stage: Stage;
  note: string;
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
  moves: { id: string; title: string; size: string; qty: number; why: string; partner: string | null; note: string; at: string }[];
}
const first = (n: string | null | undefined) => n?.trim().split(/\s+/)[0] || "A kid";

export async function loadRewardDesk(): Promise<RewardDesk | null> {
  if (!(await getLulaReviewer())) return null;
  const db = createAdminClient();
  const [orders, rewards, partners, reports, moves] = await Promise.all([
    db.from("lula_orders").select("id, number, title, size, points, status, how, note, ship_to, at:asked_at, kid_id, kid:lula_kids!inner(school, member:members!inner(full_name))").order("asked_at", { ascending: false }).limit(200),
    db.from("lula_rewards").select("id, title, about, kind, points, schools, partner_id, wear, photo_path, per_kid, ships, pickup, status, stock:lula_stock(size, qty)").order("created_at", { ascending: false }).limit(300),
    db.from("lula_partners").select("id, name, contact, email, stage, note").order("name"),
    db.from("lula_book_reports").select("id, book, author, about, moment, think, status, reply, at:created_at, kid:lula_kids!inner(school, member:members!inner(full_name))").eq("status", "review").order("created_at").limit(100),
    db.from("lula_stock_moves").select("id, size, qty, why, note, at:created_at, partner_id, reward:lula_rewards!inner(title)").order("created_at", { ascending: false }).limit(500),
  ]);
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
    rewards: (rewards.data ?? []).map(({ photo_path, ...r }) => ({ ...(r as unknown as DeskReward), photo: links.get(photo_path ?? "") ?? null })),
    partners: (partners.data ?? []).map((p) => ({ ...(p as Omit<DeskPartner, "given">), given: (moves.data ?? []).filter((m) => m.partner_id === p.id && m.why === "donated").reduce((n, m) => n + m.qty, 0) })),
    reports: (reports.data ?? []).map(({ kid, ...r }) => ({ ...(r as unknown as BookReport), kid: first((kid as unknown as KidRow).member.full_name), school: (kid as unknown as KidRow).school })),
    moves: (moves.data ?? []).slice(0, 30).map((m) => ({ id: m.id, title: (m.reward as unknown as { title: string }).title, size: m.size, qty: m.qty, why: m.why, partner: names.get(m.partner_id ?? "") ?? null, note: m.note, at: m.at as unknown as string })),
  };
}

const text = (max: number) => z.string().trim().max(max);
const Partner = z.object({ id: z.uuid().nullable(), name: text(120).min(2, "Add their name."), contact: text(120), email: z.union([z.literal(""), z.email("Check the email address.")]), stage: z.enum(Object.keys(STAGES) as [Stage, ...Stage[]]), note: text(1000) });
export async function savePartner(input: unknown): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const r = Partner.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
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
    status: z.enum(["draft", "open", "closed"]),
  })
  .refine((d) => d.ships || d.pickup, "Say how kids can get it: shipped, at an event, or both.");
export async function saveReward(input: unknown): Promise<Result<string>> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const r = RewardIn.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  const { id, ...d } = r.data;
  const t = createAdminClient().from("lula_rewards");
  const { data, error } = await (id ? t.update(d).eq("id", id) : t.insert(d)).select("id").maybeSingle();
  refresh();
  return error || !data ? no(AGAIN) : { success: true, data: data.id as string };
}
export async function startRewardPhoto(reward: string, type: string): Promise<Result<{ path: string; url: string }>> {
  if (!(await getLulaReviewer())) return no(STAFF);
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

const Move = z.object({ reward: z.uuid(), size: text(12), qty: z.number().int().min(-10_000).max(10_000).refine((n) => n !== 0, "Say how many."), why: z.enum(["donated", "bought", "count"]), partner: z.uuid().nullable(), note: text(300) });
export async function moveStock(input: unknown): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const r = Move.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  const m = r.data;
  if (m.qty < 0 && m.why !== "count") return no("To take some off the shelf, pick \"Fix the count\".");
  const { data, error } = await createAdminClient().rpc("lula_move_stock", { p_reward: m.reward, p_size: m.size, p_qty: m.qty, p_why: m.why, p_partner: m.partner, p_note: m.note, p_by: staff.id });
  refresh();
  return error ? no(AGAIN) : data ? ok : no("There aren't that many on the shelf.");
}

/** Packed and shipped, or ready at an event. `note` goes to the parent: tracking, or where and when. */
export async function sendOrder(id: string, note: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  const n = text(300).safeParse(note);
  if (!isId(id) || !n.success) return no(AGAIN);
  const { data, error } = await createAdminClient().from("lula_orders").update({ status: "sent", note: n.data, sent_at: new Date().toISOString() }).eq("id", id).eq("status", "yes").select("title, how, kid_id").maybeSingle();
  if (error || !data) return no(AGAIN);
  after(async () => {
    const p = await parentOf(data.kid_id);
    await Promise.all([p && deliver(p.email, rewardSent({ ...p, title: data.title, how: data.how, note: n.data }), { tag: "lula-reward-sent" }), logActivity(data.kid_id, [{ kind: "play", line: data.how === "ship" ? `A reward shipped: ${data.title}` : `A reward is ready to pick up: ${data.title}` }])]);
  });
  refresh();
  return ok;
}
/** They have it. The address is erased here. */
export async function finishOrder(id: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (!isId(id)) return no(AGAIN);
  const { data, error } = await createAdminClient().from("lula_orders").update({ status: "done", ship_to: "", ended_at: new Date().toISOString() }).eq("id", id).eq("status", "sent").select("id").maybeSingle();
  refresh();
  return error || !data ? no(AGAIN) : ok;
}
export async function cancelOrder(id: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (!isId(id)) return no(AGAIN);
  const { data, error } = await createAdminClient().rpc("lula_cancel_order", { p_order: id, p_from: ["asked", "yes"] });
  refresh();
  return error || !data ? no(AGAIN) : ok;
}

export async function answerReport(id: string, reply: number): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const set = REPORT_REPLIES[reply];
  if (!isId(id) || !set) return no(AGAIN);
  const db = createAdminClient();
  const { data, error } = await db.from("lula_book_reports").update({ status: set.ok ? "approved" : "again", reply, checked_by: staff.id, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "review").select("kid_id, book").maybeSingle();
  if (error || !data) return no(AGAIN);
  if (set.ok) await db.rpc("lula_credit_sync", { p_member: data.kid_id });
  after(() => logActivity(data.kid_id, [{ kind: "learn", line: set.ok ? `Got a book report approved: ${data.book}` : `Has a book report to fix: ${data.book}` }]));
  refresh();
  return ok;
}
