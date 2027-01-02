import { RecordError, RecordPage } from "@/components/admin/record-page";
import { getStaffFor } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { WorkforceDesk, type WorkerRow } from "./workforce-desk";

export const dynamic = "force-dynamic";
export const metadata = { title: "Workforce" };

interface Row extends Omit<WorkerRow, "working"> {
  assignments: { id: string; role: string | null; status: string | null; client: { organization_name: string } | null }[];
}

export default async function WorkforcePage() {
  await getStaffFor("/workforce");
  const db = await createServerSupabaseClient();
  const { data, error } = await db
    .from("workforce")
    .select(
      "id, full_name, email, phone, skills, certifications, availability_status, total_hours_worked, assignments(id, role, status, client:msp_clients(organization_name))"
    )
    .eq("is_active", true)
    .order("full_name");
  if (error) console.error("Error loading workforce:", error);
  const rows: WorkerRow[] = ((data ?? []) as unknown as Row[]).map(({ assignments, ...row }) => ({
    ...row,
    working: (assignments ?? [])
      .filter((a) => a.status === "active")
      .map((a) => `Working with ${a.client?.organization_name ?? "a client"}${a.role ? ` as ${a.role}` : ""}`),
  }));

  return (
    <RecordPage title="Workforce" intro="Graduates and technicians ready for client work.">
      {error ? <RecordError>The list didn&apos;t load. Refresh the page to try again.</RecordError> : <WorkforceDesk rows={rows} />}
    </RecordPage>
  );
}
