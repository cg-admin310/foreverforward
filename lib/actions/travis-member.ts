"use server";

// The Path Forward intake and a member's own Travis chat. Everything here acts
// on the signed-in member only.

import { revalidatePath } from "next/cache";
import { getOptionalMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertStaff } from "@/lib/email/notify";
import { ageOn } from "@/lib/network/safety";
import { missingRequired, type IntakeAnswers } from "@/lib/travis/intake";
import { isAdult, participantFor, saveIntake } from "@/lib/travis/member";

type Result<T = undefined> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });

async function adult() {
  const member = await getOptionalMember();
  return member && member.is_active && isAdult(member) ? member : null;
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
  return { success: true, data: undefined };
}

export async function saveIntakeDraft(answers: IntakeAnswers): Promise<Result<IntakeAnswers>> {
  const member = await adult();
  if (!member) return no("Sign in again to save.");
  try {
    return { success: true, data: await saveIntake(createAdminClient(), member.id, answers) };
  } catch (err) {
    console.error("Intake save failed:", err);
    return no("That didn't save. Try again.");
  }
}

/** Sends the intake to the team and puts it on the person's case (starting one if there isn't one). */
export async function submitIntake(answers: IntakeAnswers): Promise<Result> {
  const member = await adult();
  if (!member) return no("Sign in again to send this.");
  const db = createAdminClient();
  try {
    const all = await saveIntake(db, member.id, answers);
    const left = missingRequired(all);
    if (left.length) return no(`Still needed: ${left.map((q) => q.label).join(" ")}`);

    let p = await participantFor(db, member);
    if (!p) {
      const parts = (member.full_name || all.preferred_name).trim().split(/\s+/);
      const { data, error } = await db
        .from("participants")
        .insert({ first_name: parts[0], last_name: parts.slice(1).join(" "), email: member.email, phone: all.phone, city: all.city || null, program: "father_forward", status: "applicant" })
        .select("id, program, status, travis_escalation_flags")
        .single();
      if (error) throw new Error(error.message);
      p = data;
    }
    // Fills gaps on the case. It never writes over what staff recorded.
    const fill = { phone: all.phone, goals: all.goal, barriers: all.in_the_way, employment_status: all.work, it_experience_level: all.experience };
    await Promise.all(
      Object.entries(fill)
        .filter(([, v]) => v)
        .map(([k, v]) => db.from("participants").update({ [k]: v }).eq("id", p.id).is(k, null))
    );
    const { data: before } = await db.from("path_forward_intakes").select("status").eq("member_id", member.id).single();
    const { error } = await db.from("path_forward_intakes").update({ status: "submitted", submitted_at: new Date().toISOString(), participant_id: p.id }).eq("member_id", member.id);
    if (error) throw new Error(error.message);
    if (!member.participant_id) await db.from("members").update({ participant_id: p.id }).eq("id", member.id);
    await db.from("activities").insert({ activity_type: "intake", description: before?.status === "submitted" ? "Updated their Path Forward intake" : "Sent in their Path Forward intake", participant_id: p.id, metadata: {} });
    if (before?.status !== "submitted") {
      await alertStaff({
        subject: `Path Forward intake: ${member.full_name || all.preferred_name}`,
        heading: "A new intake came in.",
        summary: `${member.full_name || all.preferred_name} finished their Path Forward intake.`,
        rows: [["Goes by", all.preferred_name], ["Good time to reach them", all.contact_time], ["Class times that work", all.availability]],
        adminPath: `/travis?case=${p.id}`,
        adminLabel: "Open the case",
        replyTo: member.email,
        todo: "Take the case if it's yours, and call them at a good time.",
        tag: "intake",
      });
    }
    return { success: true, data: undefined };
  } catch (err) {
    console.error("Intake submit failed:", err);
    return no("That didn't send. Your answers are saved, so try again in a minute.");
  }
}

export async function deleteMyChat(): Promise<Result> {
  const member = await getOptionalMember();
  if (!member) return no("Sign in first.");
  const { error } = await createAdminClient().from("travis_member_messages").delete().eq("member_id", member.id);
  return error ? no("That didn't work. Try again.") : { success: true, data: undefined };
}
