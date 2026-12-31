"use server";

// Two short forms on the main site: asking us to bring a program out
// (/experiences) and asking about working here (/work-with-us). Both check
// what was typed, save it in Leads and send the emails.

import { z } from "zod";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { EXPERIENCES, EXPERIENCE_IDS } from "@/lib/data/experiences";
import { TEAM_ROLES, TEAM_ROLE_IDS } from "@/lib/data/team-roles";

export type RequestResult = { success: true } | { success: false; error: string; field?: string };

const FAILED = "That didn't go through, and nothing was sent. Try again, or call us at (323) 970-7083.";

const person = {
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.email("Enter a full email address, like name@example.com.").max(200),
  phone: z.string().trim().max(40),
  message: z.string().trim().max(2000),
  /** Hidden. Only bots fill it in. */
  website: z.string(),
};

const Visit = z.object({
  ...person,
  organization: z.string().trim().min(2, "Enter your school or organization.").max(160),
  program: z.enum(EXPERIENCE_IDS, "Pick a program."),
  room: z.enum(["", "ready", "custom", "unsure"]),
  dates: z.string().trim().max(160),
  size: z.string().trim().max(80),
  ages: z.string().trim().max(120),
});
export type VisitInput = Record<keyof z.infer<typeof Visit>, string>;

const Team = z.object({ ...person, role: z.enum(TEAM_ROLE_IDS, "Pick a role."), message: z.string().trim().min(10, "Tell us a little about yourself.").max(3000) });
export type TeamInput = Record<keyof z.infer<typeof Team>, string>;

const problem = (e: z.ZodError): RequestResult => ({ success: false, error: e.issues[0]?.message ?? "Check the form and try again.", field: String(e.issues[0]?.path[0] ?? "") });

function names(full: string) {
  const [firstName, ...rest] = full.split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}

const ROOMS = { ready: "A ready-made escape room", custom: "A custom escape room", unsure: "Not sure yet: ready-made or custom" } as const;

export async function requestVisit(input: VisitInput): Promise<RequestResult> {
  const r = Visit.safeParse(input);
  if (!r.success) return problem(r.error);
  const d = r.data;
  if (d.website) return { success: true };
  const tower = EXPERIENCES.find((e) => e.id === d.program)?.slug === "escape-room-tower";
  const saved = await routeFormSubmission({
    formType: "partner",
    formData: {
      ...names(d.name),
      email: d.email,
      phone: d.phone || undefined,
      organization: d.organization,
      partnershipType: d.program,
      preferredDates: d.dates || undefined,
      groupSize: d.size || undefined,
      ages: d.ages || undefined,
      message: [tower && d.room ? ROOMS[d.room] : "", d.message].filter(Boolean).join("\n\n"),
      source: "experience_form",
    },
  });
  return saved.success ? { success: true } : { success: false, error: FAILED };
}

export async function askToJoinTeam(input: TeamInput): Promise<RequestResult> {
  const r = Team.safeParse(input);
  if (!r.success) return problem(r.error);
  const d = r.data;
  if (d.website) return { success: true };
  const role = TEAM_ROLES.find((x) => x.id === d.role)!;
  const saved = await routeFormSubmission({
    formType: "team_interest",
    formData: { ...names(d.name), email: d.email, phone: d.phone || undefined, role: role.name, roleId: role.id, youth: role.youth, message: d.message, source: "work_with_us" },
  });
  return saved.success ? { success: true } : { success: false, error: FAILED };
}
