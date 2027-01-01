"use server";

import { getOptionalStaffUser } from "@/lib/auth";
import { canOpen, homeFor } from "@/lib/staff/areas";

/**
 * After the staff sign-in form: where this person goes. Null when the account
 * isn't staff, so the form can say so. `next` is the page they were headed to,
 * used only when it's a staff page their role can open.
 */
export async function staffLanding(next: string | null): Promise<string | null> {
  const staff = await getOptionalStaffUser();
  if (!staff) return null;
  const to = typeof next === "string" && /^\/[\w\-/?=&.%]*$/.test(next) && !next.startsWith("//") && canOpen(staff.role, next) ? next : null;
  return to ?? homeFor(staff.role);
}
