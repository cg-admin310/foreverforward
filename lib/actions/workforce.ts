"use server";

// The workforce pool: graduates and technicians ready for client work.

import { revalidatePath } from "next/cache";
import { getStaffFor } from "@/lib/auth";
import { AVAILABILITY } from "@/lib/staff/lists";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ListResult } from "@/lib/actions/resources";

export interface WorkerInput {
  full_name: string;
  email: string;
  phone: string;
  /** Comma-separated. */
  certifications: string;
  /** Comma-separated. */
  skills: string;
  availability_status: string;
}

const list = (v: string) => [...new Set(v.split(",").map((s) => s.trim().slice(0, 60)).filter(Boolean))].slice(0, 30);

export async function saveWorker(id: string | null, input: WorkerInput): Promise<ListResult> {
  await getStaffFor("/workforce");
  const full_name = input.full_name.trim().slice(0, 160);
  const email = input.email.trim().toLowerCase();
  if (!full_name) return { ok: false, message: "Type their name." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Type their email address." };
  if (!AVAILABILITY.some((a) => a.key === input.availability_status)) return { ok: false, message: "Pick whether they are available." };

  const row = {
    full_name,
    email,
    phone: input.phone.trim().slice(0, 40) || null,
    certifications: list(input.certifications),
    skills: list(input.skills),
    availability_status: input.availability_status,
  };
  const db = createAdminClient();
  if (id) {
    const { data, error } = await db.from("workforce").update(row).eq("id", id).select("id");
    if (error) return { ok: false, message: "That didn't save. Try again." };
    if (!data?.length) return { ok: false, message: "That person isn't in the pool any more. Load the page again." };
  } else {
    const { data: already, error: lookError } = await db.from("workforce").select("id, is_active").eq("email", email).maybeSingle();
    if (lookError) return { ok: false, message: "We couldn't check the pool just now. Nothing was added. Try again." };
    if (already?.is_active) return { ok: false, message: "Someone with that email is already in the pool." };
    const { error } = already
      ? await db.from("workforce").update({ ...row, is_active: true }).eq("id", already.id)
      : await db.from("workforce").insert({ ...row, is_active: true });
    if (error) return { ok: false, message: "That didn't save. Try again." };
  }
  revalidatePath("/workforce");
  return { ok: true, message: id ? "Saved." : `${full_name} is in the pool.` };
}

/** Takes someone out of the pool. Their record and hours are kept. */
export async function removeWorker(id: string): Promise<ListResult> {
  await getStaffFor("/workforce");
  const { data, error } = await createAdminClient().from("workforce").update({ is_active: false }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, message: "That didn't save. They are still in the pool. Try again." };
  revalidatePath("/workforce");
  return { ok: true, message: "Taken out of the pool. Their record is kept." };
}
