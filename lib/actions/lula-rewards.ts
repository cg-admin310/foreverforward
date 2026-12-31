"use server";

// Real rewards and book reports, from the family's side: a kid asks, their
// parent or guardian says yes and says where it goes.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { rewardAsked, rewardSent } from "@/lib/email/lula";
import { alertStaff, deliver } from "@/lib/email/notify";
import { logActivity } from "@/lib/lula/activity";
import { CONTACT } from "@/lib/lula/contact";
import { getOpen } from "@/lib/lula/open";
import { parentOf } from "@/lib/lula/parents";
import { getShelves } from "@/lib/lula/reward-shelf";
import { SAMPLE } from "@/lib/lula/sample/mode";
import * as sample from "@/lib/lula/sample/store";
import { REPORT_MIN, type BookReport, type CanAsk, type Order, type Reward } from "@/lib/lula/rewards";
import { getLulaPlayer } from "@/lib/lula/server";
import { CREDIT_NAMES, type Wallet } from "@/lib/lula/wallet";
import { managedKids } from "@/lib/lula/adults";
import { getViewer } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const };
const AGAIN = "That didn't save. Try again.";
const refresh = () => {
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula", "layout");
};
const ORDER_COLS = "id, title, size, points, status, how, note, at:asked_at";
const REPORT_COLS = "id, book, author, about, moment, think, status, reply, at:created_at";

/** The shelves, for the Reward Center inside the game. A visitor in Sky Deck sees the Littles' shelf. */
export async function rewardShelves(deck?: unknown): Promise<Reward[]> {
  const player = await getLulaPlayer();
  return getShelves(player?.school ?? (deck === true ? "little" : "teen"));
}

/** A kid's own requests, and points Forever Forward added. */
export async function myRewards(): Promise<{ orders: Order[]; credits: { kind: keyof typeof CREDIT_NAMES; points: number; at: string }[]; canAsk: CanAsk; /** Test mode only: what the pretend orders hold. */ held?: number } | null> {
  const player = await getLulaPlayer();
  if (SAMPLE && !player) return sample.sampleMine();
  if (!player) return null;
  const db = createAdminClient();
  const [{ data: orders }, { data: credits }, { data: kid }, open] = await Promise.all([
    db.from("lula_orders").select(`${ORDER_COLS}, of:reward_id, reward:lula_rewards(wear)`).eq("kid_id", player.memberId).order("asked_at", { ascending: false }).limit(100),
    db.from("lula_credits").select("kind, points, at").eq("member_id", player.memberId).order("at", { ascending: false }).limit(12),
    db.from("lula_kids").select("*, parent:lula_parents!inner(verified_at, checked_at)").eq("kid_id", player.memberId).maybeSingle(),
    getOpen(),
  ]);
  const parent = kid?.parent as unknown as { verified_at: string | null; checked_at: string | null } | undefined;
  // A code or ticket is the parent's to use, so it never comes to the kid's screen.
  return { orders: ((orders ?? []) as unknown as (Order & { reward: { wear: string } | null })[]).map(({ reward, ...o }) => ({ ...o, wear: reward?.wear ?? "", note: o.how === "digital" ? "" : o.note })), credits: (credits ?? []) as { kind: keyof typeof CREDIT_NAMES; points: number; at: string }[], canAsk: !open.prizes ? "closed" : !parent?.verified_at || !parent.checked_at ? "family" : (kid as { prizes?: boolean }).prizes ? "yes" : "off" };
}

const WHY_NOT: Record<string, string> = {
  closed: "Real-life prizes are closed for everyone right now. Your points are still yours.",
  off: "Real-life prizes are off for you. Your parent or guardian can switch them on from their family page.",
  family: "Real rewards need a parent or guardian account that we've talked with. Ask your grown-up to open their family page.",
  gone: "Somebody just got the last one. Your points are still yours.",
  limit: "You've already got one of these. Save up for something different.",
  points: "You need a few more points for this one.",
};
export async function askForReward(id: string, size: string, how: "ship" | "pickup" | null): Promise<{ success: true; wallet: Wallet | null } | { success: false; error: string }> {
  const player = await getLulaPlayer();
  // Test mode pretends for visitors. Somebody signed in to the test database gets the real rules.
  if (SAMPLE && !player) {
    const said = sample.sampleAsk(id, size, how);
    refresh();
    return said === "ok" ? { success: true, wallet: null } : no(WHY_NOT[said] ?? AGAIN);
  }
  if (!player) return no(WHY_NOT.family);
  if (!z.uuid().safeParse(id).success || typeof size !== "string" || size.length > 12) return no(AGAIN);
  if (!(await getOpen()).prizes) return no(WHY_NOT.closed);
  const db = createAdminClient();
  const { data, error } = await db.rpc("lula_ask_reward", { p_kid: player.memberId, p_reward: id, p_size: size, p_how: how === "ship" || how === "pickup" ? how : null });
  if (error) return no(AGAIN);
  if (data !== "ok") return no(WHY_NOT[data as string] ?? AGAIN);
  const [{ data: reward }, { data: wallet }] = await Promise.all([db.from("lula_rewards").select("title, points").eq("id", id).maybeSingle(), db.rpc("lula_wallet", { p_member: player.memberId }).maybeSingle()]);
  after(async () => {
    const title = reward?.title ?? "a reward";
    const p = await parentOf(player.memberId);
    await Promise.all([p && deliver(p.email, rewardAsked({ ...p, title, points: reward?.points ?? 0 }), { tag: "lula-reward-asked" }), logActivity(player.memberId, [{ kind: "play", line: `Asked for a reward: ${title}` }])]);
  });
  refresh();
  return { success: true, wallet: wallet as Wallet | null };
}
/** A kid can change their mind until their parent answers. */
export async function dropRequest(id: string): Promise<Result> {
  const player = await getLulaPlayer();
  if (SAMPLE && !player) {
    const done = sample.sampleCancel(id, ["asked"]);
    refresh();
    return done ? ok : no("Your grown-up already answered this one.");
  }
  if (!player || !z.uuid().safeParse(id).success) return no(AGAIN);
  const db = createAdminClient();
  const { data: mine } = await db.from("lula_orders").select("id").eq("id", id).eq("kid_id", player.memberId).maybeSingle();
  if (!mine) return no(AGAIN);
  const { data, error } = await db.rpc("lula_cancel_order", { p_order: id, p_from: ["asked"] });
  refresh();
  return error || !data ? no("Your grown-up already answered this one.") : ok;
}

/* The parent */

async function parent() {
  const [viewer, login] = await Promise.all([getViewer().catch(() => null), getAuthUser().catch(() => null)]);
  if (!viewer?.member.is_active || !login?.email) return null;
  const db = createAdminClient();
  const { data } = await db.from("lula_parents").select("verified_at, verified_email, checked_at, kids:lula_kids(kid_id)").eq("member_id", viewer.member.id).maybeSingle();
  if (!data?.verified_at || !data.checked_at || data.verified_email !== login.email.toLowerCase()) return null;
  return { db, name: viewer.member.full_name ?? "", kids: [...new Set([...(data.kids as unknown as { kid_id: string }[]).map((k) => k.kid_id), ...(await managedKids(db, viewer.member.id, true))])] };
}
export interface FamilyRewards {
  orders: (Order & { kid: string; ships: boolean; pickup: boolean; digital: boolean })[];
  reports: (BookReport & { kid: string })[];
  /** Points each kid has to spend. */
  points: Record<string, number>;
}
export async function loadFamilyRewards(): Promise<FamilyRewards | null> {
  const p = await parent();
  if (SAMPLE && !p) return sample.sampleFamily();
  if (!p?.kids.length) return null;
  const [{ data: orders }, { data: reports }, wallets] = await Promise.all([
    p.db.from("lula_orders").select(`${ORDER_COLS}, kid:kid_id, reward:lula_rewards(ships, pickup, digital, wear)`).in("kid_id", p.kids).order("asked_at", { ascending: false }).limit(60),
    p.db.from("lula_book_reports").select(`${REPORT_COLS}, kid:kid_id`).in("kid_id", p.kids).order("created_at", { ascending: false }).limit(60),
    Promise.all(p.kids.map((k) => p.db.rpc("lula_wallet", { p_member: k }).maybeSingle())),
  ]);
  return {
    orders: ((orders ?? []) as unknown as (Order & { kid: string; reward: { ships: boolean; pickup: boolean; digital: boolean; wear: string } })[]).map(({ reward, ...o }) => ({ ...reward, ...o })),
    reports: (reports ?? []) as unknown as FamilyRewards["reports"],
    points: Object.fromEntries(p.kids.map((k, i) => {
      const w = wallets[i].data as Wallet | null;
      return [k, w ? Math.max(0, w.earned + w.credits - w.spent - w.held) : 0];
    })),
  };
}

const Answer = z.object({ id: z.uuid(), how: z.enum(["ship", "pickup", "digital", "no"]), to: z.string().trim().max(400).default("") });
export async function answerReward(input: unknown): Promise<Result> {
  const r = Answer.safeParse(input);
  if (!r.success) return no(AGAIN);
  const { id, how, to } = r.data;
  if (how === "ship" && to.length < 12) return no("Add the full address: name, street, city, state and ZIP.");
  const p = await parent();
  if (SAMPLE && !p) {
    const done = sample.sampleAnswer(id, how, to);
    refresh();
    return done ? ok : no("That one was already answered.");
  }
  if (!p) return no("Sign in with your own account first.");
  const { data: order } = await p.db.from("lula_orders").select("number, title, size, kid_id, reward:lula_rewards(ships, pickup, digital)").eq("id", id).in("kid_id", p.kids).eq("status", "asked").maybeSingle();
  if (!order) return no("That one was already answered.");
  if (how === "no") {
    const { data } = await p.db.rpc("lula_cancel_order", { p_order: id, p_from: ["asked"] });
    refresh();
    return data ? ok : no(AGAIN);
  }
  if (!(await getOpen()).prizes) return no("Real-life prizes are closed for everyone right now, so this one waits. Nothing was sent.");
  const reward = order.reward as unknown as { ships: boolean; pickup: boolean; digital: boolean };
  if (!{ ship: reward.ships, pickup: reward.pickup, digital: reward.digital }[how]) return no("That one can't be sent that way.");
  const { data, error } = await p.db.from("lula_orders").update({ status: "yes", how, ship_to: how === "ship" ? to : "", answered_at: new Date().toISOString() }).eq("id", id).eq("status", "asked").select("id").maybeSingle();
  if (error || !data) return no(AGAIN);
  // Codes we already have go out right away. Without one, staff get the order like any other.
  if (how === "digital") {
    const { data: code } = await p.db.rpc("lula_send_code", { p_order: id });
    if (code) {
      after(async () => {
        const to = await parentOf(order.kid_id);
        if (to) await deliver(to.email, rewardSent({ ...to, title: order.title, how, note: code as string }), { tag: "lula-reward-sent" });
      });
      refresh();
      return ok;
    }
  }
  after(() =>
    alertStaff({ tag: "lula-reward", subject: `LULA reward to pack: ${order.title}`, heading: "A parent said yes to a reward.", summary: `Order ${order.number}: ${order.title}${order.size ? `, size ${order.size}` : ""}.`, rows: [["How", how === "ship" ? "Ship it. The address is on the rewards page" : how === "digital" ? "It's digital, and we're out of codes. Send one from the rewards page" : "They'll pick it up at an event"]], adminPath: "/learning-network/lula/rewards", adminLabel: "Open the order", todo: "Pack it, then mark it sent." })
  );
  refresh();
  return ok;
}

/* Book reports */

export async function myReports(): Promise<BookReport[]> {
  const player = await getLulaPlayer();
  if (!player) return [];
  const { data } = await createAdminClient().from("lula_book_reports").select(REPORT_COLS).eq("kid_id", player.memberId).order("created_at", { ascending: false }).limit(60);
  return (data ?? []) as unknown as BookReport[];
}
const text = (max: number) => z.string().trim().max(max);
const Report = z.object({ id: z.uuid().nullable(), book: text(120).min(1, "Add the book's title."), author: text(100).min(2, "Add who wrote it."), about: text(4000), moment: text(3000), think: text(4000) });
export async function sendReport(input: unknown): Promise<Result> {
  const player = await getLulaPlayer();
  if (!player) return no("Book reports need an account, so we know whose points to add.");
  const r = Report.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? AGAIN);
  const { id, ...d } = r.data;
  const min = REPORT_MIN[player.school ?? "middle"];
  const short = [d.about, d.moment, d.think].findIndex((t, i) => t.length < min[i]);
  if (short >= 0) return no(["Say a little more about what happens.", "Say a little more about the part you picked.", "Say a little more about what you think."][short]);
  if (CONTACT.test(Object.values(d).join("\n"))) return no("Leave out links, phone numbers, emails and accounts.");
  const db = createAdminClient();
  const { data: kid } = await db.from("lula_kids").select("kid_id").eq("kid_id", player.memberId).maybeSingle();
  if (!kid) return no("Book reports need an account your parent or guardian set up.");
  const { data: mine } = await db.from("lula_book_reports").select("id, book, status").eq("kid_id", player.memberId);
  if ((mine ?? []).filter((m) => m.status === "review").length >= 3) return no("You have three waiting for us to read. Give us a day or two.");
  if ((mine ?? []).some((m) => m.id !== id && m.book.toLowerCase() === d.book.toLowerCase())) return no("You already turned in a report on that book.");
  const now = new Date().toISOString();
  const { data, error } = id
    ? await db.from("lula_book_reports").update({ ...d, status: "review", reply: null, updated_at: now }).eq("id", id).eq("kid_id", player.memberId).eq("status", "again").select("id").maybeSingle()
    : await db.from("lula_book_reports").insert({ ...d, kid_id: player.memberId }).select("id").maybeSingle();
  if (error || !data) return no(AGAIN);
  after(() =>
    Promise.all([
      logActivity(player.memberId, [{ kind: "learn", line: `Turned in a book report: ${d.book}` }]),
      alertStaff({ tag: "lula-report", subject: `LULA book report: ${d.book}`, heading: "A book report came in.", summary: `Somebody read "${d.book}" by ${d.author}.`, rows: [], adminPath: "/learning-network/lula/rewards#reports", adminLabel: "Read it", todo: "Read it, then approve it or send it back with a set reply." }),
    ])
  );
  refresh();
  return ok;
}
