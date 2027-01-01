import { RecordEmpty, RecordError, RecordPage, recordCard, recordTag } from "@/components/admin/record-page";
import { getStaffFor } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Workforce" };

interface Row {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  skills: string[] | null;
  certifications: string[] | null;
  availability_status: string | null;
  total_hours_worked: number | null;
  assignments: { id: string; role: string | null; status: string | null; client: { organization_name: string } | null }[];
}

export default async function WorkforcePage() {
  const staff = await getStaffFor("/workforce");
  const intro = "Graduates and technicians ready for client work.";
  if (staff.role !== "super_admin" && staff.role !== "sales_lead") {
    return (
      <RecordPage title="Workforce" intro={intro}>
        <RecordEmpty title="This page is for admins and sales leads" />
      </RecordPage>
    );
  }

  const db = await createServerSupabaseClient();
  const { data, error } = await db
    .from("workforce")
    .select(
      "id, full_name, email, phone, skills, certifications, availability_status, total_hours_worked, assignments(id, role, status, client:msp_clients(organization_name))"
    )
    .eq("is_active", true)
    .order("full_name");
  if (error) console.error("Error loading workforce:", error);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <RecordPage title="Workforce" intro={intro}>
      {error ? (
        <RecordError>The list didn&apos;t load. Refresh the page to try again.</RecordError>
      ) : rows.length === 0 ? (
        <RecordEmpty title="No one in the workforce pool yet" />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const active = row.assignments.filter((a) => a.status === "active");
            const tags = [...(row.certifications ?? []), ...(row.skills ?? [])];
            return (
              <li key={row.id} className={`${recordCard} space-y-3 p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-[#0F1E45]">{row.full_name}</h2>
                  {row.availability_status && (
                    <span className={`${recordTag} capitalize`}>{row.availability_status.replace(/_/g, " ")}</span>
                  )}
                </div>
                <div className="space-y-1 text-sm">
                  {row.email && (
                    <a href={`mailto:${row.email}`} className="block break-all text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.email}
                    </a>
                  )}
                  {row.phone && (
                    <a href={`tel:${row.phone}`} className="block text-[var(--ff-accent)] underline-offset-2 hover:underline">
                      {row.phone}
                    </a>
                  )}
                </div>
                {tags.length > 0 && <p className="text-sm text-[var(--ff-muted)]">{tags.join(", ")}</p>}
                {active.map((a) => (
                  <p key={a.id} className="text-sm text-[#0F1E45]">
                    Working with {a.client?.organization_name ?? "a client"}
                    {a.role ? ` as ${a.role}` : ""}
                  </p>
                ))}
                <p className="text-sm text-[var(--ff-subtle)]">{row.total_hours_worked ?? 0} hours worked</p>
              </li>
            );
          })}
        </ul>
      )}
    </RecordPage>
  );
}
