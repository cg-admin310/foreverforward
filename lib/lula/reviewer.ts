import "server-only";
import { getOptionalStaffUser, type StaffUser } from "@/lib/auth";
import { SAMPLE } from "./sample/mode";

const TESTER: StaffUser = { id: "00000000-0000-4000-8000-000000000001", email: "", full_name: "Test staff", role: "super_admin" };

/** Staff who may approve what kids see. */
export async function getLulaReviewer() {
  if (SAMPLE) return TESTER;
  const staff = await getOptionalStaffUser();
  return staff && (staff.role === "super_admin" || staff.role === "case_worker") ? staff : null;
}
