"use server";

// Staff side of the giving list: the link to send, a new link when one has
// gone too far, and the suggested gift beside each option. The gifts are the
// same ones personal packets show, so there is one set of numbers.

import { z } from "zod";
import { SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { getDonorStaff } from "@/lib/donors";
import { getPacketAmounts } from "@/lib/proposals/data";
import { givingUrl, raiseGivingVersion } from "@/lib/proposals/giving";
import type { PacketAmount, PacketAmounts } from "@/lib/proposals/types";
import { createAdminClient } from "@/lib/supabase/admin";

type Result<T = object> = ({ success: true } & T) | { success: false; error: string };

export async function loadGivingList(): Promise<{ url: string; amounts: PacketAmounts }> {
  await getDonorStaff();
  const [url, amounts] = await Promise.all([givingUrl(), getPacketAmounts()]);
  return { url, amounts };
}

/** Every link sent so far stops working; the new one comes back. */
export async function newGivingLink(): Promise<Result<{ url: string }>> {
  await getDonorStaff();
  if (!(await raiseGivingVersion())) return { success: false, error: "That didn't save, so the old link still works. Try again." };
  return { success: true, url: await givingUrl() };
}

const Line = z.object({
  /** "amount": a dollar figure. "talk": "Let's talk". "none": no number beside it. */
  show: z.enum(["amount", "talk", "none"]),
  amount: z.number().int().min(1).max(5_000_000).nullable(),
  unit: z.enum(["each", "child", "year", "group", ""]),
  note: z.string().trim().max(60),
});
const Lines = z.record(z.string(), Line);
export type GivingLine = z.infer<typeof Line>;

export async function saveGivingAmounts(input: unknown): Promise<Result> {
  await getDonorStaff();
  const r = Lines.safeParse(input);
  if (!r.success) return { success: false, error: "Check the amounts: whole dollars, no cents." };
  const before = await getPacketAmounts();
  // Start from what's saved, so anything this form doesn't show (a group price) is kept.
  const next: PacketAmounts = { ...before };
  for (const o of SPONSOR_OPTIONS) {
    const l = r.data[o.id];
    if (!l) continue;
    if (l.show === "none") {
      delete next[o.id];
      continue;
    }
    if (l.show === "amount" && l.amount == null) return { success: false, error: `${o.name} needs a dollar amount, or pick "Let's talk".` };
    const line: PacketAmount = { amount: l.show === "talk" ? null : l.amount };
    if (l.show === "amount" && l.unit) line.unit = l.unit;
    if (l.show === "amount" && l.note) line.note = l.note;
    const group = before[o.id]?.group;
    if (l.show === "amount" && group) line.group = group;
    next[o.id] = line;
  }
  try {
    const { error } = await createAdminClient().from("sponsor_settings").upsert({ id: "packet-amounts", data: next, updated_at: new Date().toISOString() });
    if (error) return { success: false, error: "That didn't save. Try again." };
  } catch {
    return { success: false, error: "That didn't save. Try again." };
  }
  return { success: true };
}
