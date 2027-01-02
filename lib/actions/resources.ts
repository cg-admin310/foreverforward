"use server";

// The resource list: places staff send families for help. Travis reads the
// same list when a case manager asks it where to send someone.

import { revalidatePath } from "next/cache";
import { getStaffFor } from "@/lib/auth";
import { RESOURCE_KINDS } from "@/lib/staff/lists";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ListResult {
  ok: boolean;
  message: string;
}

export interface ResourceInput {
  name: string;
  category: string;
  description: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  website: string;
  address_line1: string;
  city: string;
  state: string;
  zip_code: string;
  hours_of_operation: string;
  eligibility_requirements: string;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "") || null;

export async function saveResource(id: string | null, input: ResourceInput): Promise<ListResult> {
  await getStaffFor("/resources");
  const name = text(input.name, 160);
  if (!name) return { ok: false, message: "Type the name of the place." };
  if (!RESOURCE_KINDS.some((k) => k.key === input.category)) return { ok: false, message: "Pick what kind of help it is." };
  const website = text(input.website, 300);
  if (website && !/^https?:\/\/\S+\.\S+/i.test(website)) return { ok: false, message: "The website must start with https:// or http://" };
  const email = text(input.contact_email, 200);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "That email doesn't look right." };

  const row = {
    name,
    category: input.category,
    description: text(input.description, 1200),
    contact_name: text(input.contact_name, 160),
    contact_phone: text(input.contact_phone, 40),
    contact_email: email,
    website,
    address_line1: text(input.address_line1, 200),
    city: text(input.city, 100),
    state: text(input.state, 2)?.toUpperCase() ?? null,
    zip_code: text(input.zip_code, 10),
    hours_of_operation: text(input.hours_of_operation, 200),
    eligibility_requirements: text(input.eligibility_requirements, 600),
  };

  const db = createAdminClient();
  if (id) {
    const { data, error } = await db.from("resources").update(row).eq("id", id).select("id");
    if (error) return { ok: false, message: "That didn't save. Try again." };
    if (!data?.length) return { ok: false, message: "That place isn't on the list any more. Load the page again." };
  } else {
    const { error } = await db.from("resources").insert({ ...row, is_active: true, is_verified: false });
    if (error) return { ok: false, message: "That didn't save. Try again." };
  }
  revalidatePath("/resources");
  return { ok: true, message: id ? "Saved." : `${name} is on the list. Mark it checked once someone has called to confirm the details.` };
}

/** Checked means someone on staff confirmed the details are still right. */
export async function setResourceChecked(id: string, checked: boolean): Promise<ListResult> {
  await getStaffFor("/resources");
  const { data, error } = await createAdminClient()
    .from("resources")
    .update({ is_verified: checked, verified_at: checked ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { ok: false, message: "That didn't save. Try again." };
  revalidatePath("/resources");
  return { ok: true, message: checked ? "Marked checked." : "Marked not checked." };
}

/** Takes a place off the list. The row is kept, so nothing is lost. */
export async function removeResource(id: string): Promise<ListResult> {
  await getStaffFor("/resources");
  const { data, error } = await createAdminClient().from("resources").update({ is_active: false }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, message: "That wasn't taken off. It is still on the list. Try again." };
  revalidatePath("/resources");
  return { ok: true, message: "Taken off the list." };
}
