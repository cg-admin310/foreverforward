import { RecordError, RecordPage, recordCard, recordTag } from "@/components/admin/record-page";
import { getStaffUser } from "@/lib/auth";
import { CONTACT_INFO } from "@/lib/constants";
import { EVENT_TIMEZONE } from "@/lib/event-time";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

const ROLES: Record<UserRole, string> = {
  super_admin: "Admin",
  case_worker: "Case worker",
  sales_lead: "Sales lead",
  technician: "Technician",
  event_coordinator: "Event coordinator",
};

interface Member {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
  is_active: boolean | null;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: EVENT_TIMEZONE });

function Details({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className={`${recordCard} p-6`}>
      <h2 className="font-semibold text-[#0F1E45]">{title}</h2>
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[var(--ff-subtle)]">{label}</dt>
            <dd className="mt-0.5 break-words text-[#0F1E45]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Everyone with a staff login, and when they last used it. Admins only. */
async function loadTeam(): Promise<{ team: (Member & { lastSignIn: string | null })[]; failed: boolean }> {
  const db = createAdminClient();
  const { data, error } = await db.from("users").select("id, full_name, email, role, is_active").order("full_name");
  if (error) {
    console.error("Error loading the staff list:", error);
    return { team: [], failed: true };
  }
  const team = await Promise.all(
    (data as Member[]).map(async (m) => {
      const { data: login } = await db.auth.admin.getUserById(m.id);
      return { ...m, lastSignIn: login?.user?.last_sign_in_at ?? null };
    })
  );
  return { team, failed: false };
}

export default async function SettingsPage() {
  const staff = await getStaffUser();
  const isAdmin = staff.role === "super_admin";
  const { team, failed } = isAdmin ? await loadTeam() : { team: [], failed: false };

  return (
    <RecordPage title="Settings" intro="Your account, the staff team and the details on file for Forever Forward.">
      <Details
        title="Your account"
        rows={[
          ["Name", staff.full_name || "Not set"],
          ["Email", staff.email],
          ["Role", ROLES[staff.role] ?? staff.role],
        ]}
      />

      {isAdmin && (
        <section className="space-y-3">
          <h2 className="font-semibold text-[#0F1E45]">Staff team</h2>
          {failed ? (
            <RecordError>The staff list didn&apos;t load. Refresh the page to try again.</RecordError>
          ) : (
            <div className={`${recordCard} overflow-x-auto`}>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#CBD2E3] bg-[#F5F7FC] text-[var(--ff-muted)]">
                  <tr>
                    {["Name", "Role", "Login", "Last signed in"].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD2E3]">
                  {team.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0F1E45]">{m.full_name || "No name set"}</p>
                        <p className="text-xs text-[var(--ff-subtle)]">{m.email}</p>
                      </td>
                      <td className="px-4 py-3 text-[var(--ff-muted)]">{ROLES[m.role] ?? m.role}</td>
                      <td className="px-4 py-3">
                        <span className={recordTag}>{m.is_active === false ? "Turned off" : "On"}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--ff-muted)]">{m.lastSignIn ? day(m.lastSignIn) : "Never"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <Details
        title="Organization"
        rows={[
          ["Name", "Forever Forward Foundation"],
          ["EIN", CONTACT_INFO.ein],
          ["Phone", CONTACT_INFO.phone],
          ["Email", CONTACT_INFO.email],
          ["Address", CONTACT_INFO.address],
          ["Website", CONTACT_INFO.website],
        ]}
      />
    </RecordPage>
  );
}
