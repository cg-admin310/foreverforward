"use server";

// A member's own optional settings on their profile:
// - "Help us report who we serve": optional demographic answers
//   (net_member_demographics). Only when the org asks (net_orgs.collect_demographics)
//   AND the member is 18 or older by the birth date on file. Minors and
//   anyone with no birth date are refused here, whatever the browser sends.
//   Reports only ever show totals, with groups under 5 hidden, never a name.
// - Weekly reminders (members.learning_reminders), also 18 and over only.

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, getViewer, NOT_ALLOWED } from "@/lib/network/access";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { NETWORK_BASE } from "@/lib/network/constants";
import {
  COVERED_OPTIONS,
  EDUCATION_OPTIONS,
  EMPLOYMENT_OPTIONS,
  EMPTY_ANSWERS,
  GENDER_OPTIONS,
  PREFER_NOT,
  RACE_OPTIONS,
  VETERAN_OPTIONS,
  type DemoOption,
  type DemographicAnswers,
} from "@/lib/network/demographics";
import type { ActionResult } from "@/lib/network/types";

const ADULTS_ONLY = "These questions are only for members 18 and over.";

function isAdult(dateOfBirth: string | null | undefined): boolean {
  const age = dateOfBirth ? ageOn(dateOfBirth) : null;
  return age !== null && age >= ADULT_AGE;
}

export interface MyPeopleSettings {
  /** 18 or older with a birth date on file. */
  adult: boolean;
  /** The org asks the optional questions. */
  orgAsks: boolean;
  /** Saved answers, or null when they haven't answered (or removed them). */
  answers: DemographicAnswers | null;
  reminders: boolean;
}

export async function getMyPeopleSettings(orgId: string): Promise<ActionResult<MyPeopleSettings>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const member = access.viewer.member;
  const db = createAdminClient();
  const [{ data: row }, { data: prefs }] = await Promise.all([
    db.from("net_member_demographics").select("*").eq("member_id", member.id).maybeSingle(),
    db.from("members").select("learning_reminders").eq("id", member.id).maybeSingle(),
  ]);
  const adult = isAdult(member.date_of_birth);
  return {
    success: true,
    data: {
      adult,
      orgAsks: !!access.org.collect_demographics,
      answers: row
        ? {
            zip: (row.zip as string | null) ?? "",
            gender: (row.gender as string | null) ?? "",
            race_ethnicity: Array.isArray(row.race_ethnicity) ? (row.race_ethnicity as string[]) : [],
            veteran: (row.veteran as string | null) ?? "",
            employment_status: (row.employment_status as string | null) ?? "",
            education_level: (row.education_level as string | null) ?? "",
            covered_populations: Array.isArray(row.covered_populations) ? (row.covered_populations as string[]) : [],
          }
        : null,
      reminders: adult && prefs?.learning_reminders === true,
    },
  };
}

function one(options: DemoOption[], v: unknown): string | null {
  return typeof v === "string" && options.some((o) => o.id === v) ? v : null;
}

/** Known ids only; "prefer not to say" or "none of these" stand alone. */
function many(options: DemoOption[], v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const picked = [...new Set(v.filter((x): x is string => typeof x === "string" && options.some((o) => o.id === x)))];
  if (picked.includes(PREFER_NOT)) return [PREFER_NOT];
  if (picked.includes("none") && picked.length > 1) return picked.filter((x) => x !== "none");
  return picked;
}

export async function saveDemographics(orgId: string, input: DemographicAnswers): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  if (!access.org.collect_demographics) return { success: false, error: `${access.org.name} doesn't ask these questions.` };
  const member = access.viewer.member;
  if (!isAdult(member.date_of_birth)) return { success: false, error: ADULTS_ONLY };

  const a = { ...EMPTY_ANSWERS, ...(input ?? {}) };
  const zip = typeof a.zip === "string" ? a.zip.trim() : "";
  if (zip && !/^\d{5}$/.test(zip)) return { success: false, error: "Enter a 5-digit zip code, or leave it blank." };

  const db = createAdminClient();
  const { error } = await db.from("net_member_demographics").upsert(
    {
      member_id: member.id,
      zip: zip || null,
      gender: one(GENDER_OPTIONS, a.gender),
      race_ethnicity: many(RACE_OPTIONS, a.race_ethnicity),
      veteran: one(VETERAN_OPTIONS, a.veteran),
      employment_status: one(EMPLOYMENT_OPTIONS, a.employment_status),
      education_level: one(EDUCATION_OPTIONS, a.education_level),
      covered_populations: many(COVERED_OPTIONS, a.covered_populations),
    },
    { onConflict: "member_id" }
  );
  if (error) return { success: false, error: "Could not save your answers. Try again." };
  revalidatePath(`${NETWORK_BASE}/${access.org.slug}/profile`);
  return { success: true };
}

/** Deletes every answer. Always allowed for the signed-in member, whatever their age or org. */
export async function removeDemographics(): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return NOT_ALLOWED;
  const db = createAdminClient();
  const { error } = await db.from("net_member_demographics").delete().eq("member_id", viewer.member.id);
  if (error) return { success: false, error: "Could not remove your answers. Try again." };
  revalidatePath(NETWORK_BASE, "layout");
  return { success: true };
}

/**
 * Weekly "pick up where you left off" emails. Turning them on needs a birth
 * date showing 18 or older; turning them off is always allowed.
 */
export async function setLearningReminders(enabled: boolean): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return NOT_ALLOWED;
  const on = enabled === true;
  if (on && !isAdult(viewer.member.date_of_birth)) return { success: false, error: "Reminders are for members 18 and over." };
  const db = createAdminClient();
  const { error } = await db.from("members").update({ learning_reminders: on }).eq("id", viewer.member.id);
  if (error) return { success: false, error: "Could not save. Try again." };
  return { success: true };
}
