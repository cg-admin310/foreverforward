import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canOpen, homeFor } from "@/lib/staff/areas";
import type { UserRole, Member } from "@/types/database";

/** The authenticated Supabase auth user, or null. */
export async function getAuthUser() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export interface StaffUser {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
}

/**
 * Requires an authenticated staff member (a row in `users`). Redirects to
 * /login otherwise. Reads the role with the service-role client (server-only).
 */
export const getStaffUser = cache(async (): Promise<StaffUser> => {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data } = await admin
    .from("users")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .single();

  // Signed in, but not as staff: the sign-in page says so instead of showing an empty form.
  if (!data || data.is_active === false) redirect("/login?not=staff");

  return {
    id: data.id,
    email: data.email,
    full_name: data.full_name,
    role: data.role as UserRole,
  };
});

/**
 * Staff whose role includes this area, for the actions behind a staff page
 * (the page itself is checked by its layout, lib/staff/guard.tsx). The area is
 * a path from lib/staff/areas.ts. Anyone else is sent to their own home and
 * the action stops there, so a save or delete can't be reached by calling it
 * directly.
 */
export async function getStaffFor(area: string): Promise<StaffUser> {
  const staff = await getStaffUser();
  if (!canOpen(staff.role, area)) redirect(homeFor(staff.role));
  return staff;
}

/** Staff user or null (no redirect) — for pages shared by staff + others. */
export async function getOptionalStaffUser(): Promise<StaffUser | null> {
  const user = await getAuthUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("users")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .single();
  if (!data || data.is_active === false) return null;
  return {
    id: data.id,
    email: data.email,
    full_name: data.full_name,
    role: data.role as UserRole,
  };
}

/** Member row or null (no redirect). */
export async function getOptionalMember(): Promise<Member | null> {
  const user = await getAuthUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("members").select("*").eq("id", user.id).single();
  return (data as Member) ?? null;
}
