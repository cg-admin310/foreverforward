import { RecordError, RecordPage } from "@/components/admin/record-page";
import { getStaffFor } from "@/lib/auth";
import { EVENT_TIMEZONE } from "@/lib/event-time";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ResourceDesk, type ResourceRow } from "./resource-desk";

export const dynamic = "force-dynamic";
export const metadata = { title: "Resources" };

export default async function ResourcesPage() {
  await getStaffFor("/resources");
  const db = await createServerSupabaseClient();
  const { data, error } = await db
    .from("resources")
    .select(
      "id, name, category, description, contact_name, contact_phone, contact_email, website, address_line1, city, state, zip_code, hours_of_operation, eligibility_requirements, is_verified, verified_at"
    )
    .eq("is_active", true)
    .order("category")
    .order("name");
  if (error) console.error("Error loading resources:", error);
  const rows = ((data ?? []) as (Omit<ResourceRow, "checkedOn"> & { verified_at: string | null })[]).map(({ verified_at, ...row }) => ({
    ...row,
    checkedOn: verified_at ? new Date(verified_at).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: EVENT_TIMEZONE }) : null,
  }));

  return (
    <RecordPage title="Resources" intro="Places to send families for food, housing, childcare, work and more. Travis looks here too when you ask it where to send someone.">
      {error ? <RecordError>The resources didn&apos;t load. Refresh the page to try again.</RecordError> : <ResourceDesk rows={rows} />}
    </RecordPage>
  );
}
