import "server-only";
import { getOptionalStaffUser } from "@/lib/auth";

/** Staff who may approve what kids see. */
export async function getLulaReviewer() {
  const staff = await getOptionalStaffUser();
  return staff && (staff.role === "super_admin" || staff.role === "case_worker") ? staff : null;
}
