"use server";

// What a client can do on their own page, from their account or from the
// private link in an email. Everything acts on the person asking, only.

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getOptionalMember } from "@/lib/auth";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { ageOn } from "@/lib/network/safety";
import { askToConnect, bookTime, cancelTime, currentClient, loadDesk, openLink, saveIntake, submitIntake, tickStep, type Client, type Result, type Via } from "@/lib/travis/client";
import { chatRows } from "@/lib/travis/chat";
import type { IntakeAnswers } from "@/lib/travis/intake";
import { CLIENT_COOKIE } from "@/lib/travis/links";
import type { ClientDesk } from "@/lib/travis/types";

const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: undefined };

async function as<T>(via: Via, run: (db: AdminClient, c: Client) => Promise<Result<T>>): Promise<Result<T>> {
  const db = createAdminClient();
  try {
    const c = await currentClient(via === "link" ? "link" : "account", db);
    if (!c) return no(via === "link" ? "This page timed out. Open the link in your email again. Your answers are saved." : "Sign in again to keep going.");
    return await run(db, c);
  } catch (err) {
    console.error("Client action failed:", err);
    return no("That didn't work. Try again in a minute.");
  }
}

/** They say they're 18 or older. Nothing on the page shows before this. */
export async function confirmAdult(): Promise<Result> {
  const db = createAdminClient();
  const link = await openLink(db);
  if (!link) return no("This link has expired. Ask us for a new one.");
  const { error } = await db.from("client_links").update({ adult_at: new Date().toISOString() }).eq("id", link.id);
  if (error) return no("That didn't work. Try again.");
  revalidatePath("/my");
  return ok;
}

/** For a shared phone or a library computer. */
export async function closePage(): Promise<void> {
  (await cookies()).delete(CLIENT_COOKIE);
  revalidatePath("/my");
}

/** Only fills in a missing birth date. It can't change one that's on file. */
export async function confirmBirthDate(date: string): Promise<Result> {
  const member = await getOptionalMember();
  if (!member) return no("Sign in first.");
  if (member.date_of_birth) return no("Your birth date is already on file. Email us if it's wrong.");
  const age = ageOn(date);
  if (age === null || age > 110) return no("Enter your full birth date.");
  if (age < 13) return no("This part is for adults in our programs.");
  const { error } = await createAdminClient().from("members").update({ date_of_birth: date }).eq("id", member.id).is("date_of_birth", null);
  if (error) return no("That didn't save. Try again.");
  revalidatePath("/network", "layout");
  return ok;
}

export async function refreshDesk(via: Via): Promise<Result<ClientDesk>> {
  return as(via, async (db, c) => ({ success: true, data: await loadDesk(db, c) }));
}

export async function saveAnswers(via: Via, answers: IntakeAnswers): Promise<Result> {
  return as(via, async (db, c) => {
    if (via === "link" && (await loadDesk(db, c)).intake.sent) return no("Your intake was already sent. Ask your case manager to change an answer.");
    await saveIntake(db, c, answers);
    return ok;
  });
}

export async function sendIntake(via: Via, answers: IntakeAnswers): Promise<Result> {
  return as(via, async (db, c) => {
    if (via === "link" && (await loadDesk(db, c)).intake.sent) return ok;
    return submitIntake(db, c, answers);
  });
}

const Booking = z.object({ startsAt: z.string().max(40), kind: z.enum(["call", "video", "in_person"]), about: z.string().max(300).optional(), move: z.uuid().optional() });

export async function bookMyTime(via: Via, input: z.infer<typeof Booking>): Promise<Result<string>> {
  const r = Booking.safeParse(input);
  if (!r.success) return no("Pick a time and try again.");
  return as(via, (db, c) => bookTime(db, c, r.data));
}

export async function cancelMyTime(via: Via, id: string): Promise<Result<string>> {
  return as(via, (db, c) => cancelTime(db, c, id));
}

export async function tickMyStep(via: Via, id: string, done: boolean): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return no("That step isn't there anymore.");
  return as(via, (db, c) => tickStep(db, c, id, done === true));
}

export async function setMyReminders(via: Via, on: boolean): Promise<Result> {
  return as(via, async (db, c) => {
    if (!c.person) return no("There's nothing to remind you about yet.");
    const { error } = await db.from("participants").update({ reminders_on: on === true }).eq("id", c.person.id);
    return error ? no("That didn't save. Try again.") : ok;
  });
}

export async function connectMyFile(): Promise<Result<string>> {
  return as("account", askToConnect);
}

export async function deleteMyChat(via: Via): Promise<Result> {
  return as(via, async (db, c) => {
    const { data } = await chatRows(db, c, "id").limit(5000);
    const ids = ((data ?? []) as unknown as { id: string }[]).map((r) => r.id);
    // In batches: a long list of ids doesn't fit in one address.
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await db.from("travis_member_messages").delete().in("id", ids.slice(i, i + 100));
      if (error) return no("That didn't work. Try again.");
    }
    return ok;
  });
}
