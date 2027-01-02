import { RecordError, RecordPage, recordCard } from "@/components/admin/record-page";
import { getStaffUser } from "@/lib/auth";
import { CONTACT_INFO } from "@/lib/constants";
import { EVENT_TIMEZONE } from "@/lib/event-time";
import { createAdminClient } from "@/lib/supabase/admin";
import { ROLE_NAMES, menuFor } from "@/lib/staff/areas";
import type { UserRole } from "@/types/database";
import { TeamDesk } from "./team-desk";
import { MyName } from "./my-name";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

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

/** Everyone with a staff login, and when they last used it (undefined: that record didn't load). Admins only. */
async function loadTeam(): Promise<{ team: (Member & { lastSignIn: string | null | undefined })[]; failed: boolean }> {
  const db = createAdminClient();
  const { data, error } = await db.from("users").select("id, full_name, email, role, is_active").order("full_name");
  if (error) {
    console.error("Error loading the staff list:", error);
    return { team: [], failed: true };
  }
  const team = await Promise.all(
    (data as Member[]).map(async (m) => {
      // One sign-in record that won't load must not take the whole list down.
      const login = await db.auth.admin.getUserById(m.id).then((r) => (r.error ? null : r.data?.user ?? null), () => null);
      return { ...m, lastSignIn: login ? login.last_sign_in_at ?? null : undefined };
    })
  );
  return { team, failed: false };
}

export default async function SettingsPage() {
  const staff = await getStaffUser();
  const isAdmin = staff.role === "super_admin";
  const { team, failed } = isAdmin ? await loadTeam() : { team: [], failed: false };

  return (
    <RecordPage title="Settings" intro={isAdmin ? "Your account, the staff team and the details on file for Forever Forward. Add staff, change a role or turn a login off here." : "Your account and the details on file for Forever Forward."}>
      <Details
        title="Your account"
        rows={[
          ["Name", staff.full_name || "Not set"],
          ["Email", staff.email],
          ["Role", ROLE_NAMES[staff.role] ?? staff.role],
        ]}
      />
      <MyName name={staff.full_name || ""} />

      {isAdmin &&
        (failed ? (
          <section className="space-y-3">
            <h2 className="font-semibold text-[#0F1E45]">Staff team</h2>
            <RecordError>The staff list didn&apos;t load. Refresh the page to try again.</RecordError>
          </section>
        ) : (
          <TeamDesk
            meId={staff.id}
            team={team.map((m) => ({ ...m, lastSignIn: m.lastSignIn === undefined ? null : m.lastSignIn ? day(m.lastSignIn) : "Never" }))}
            roles={Object.entries(ROLE_NAMES).map(([key, name]) => ({
              key,
              name,
              opens: menuFor(key).flatMap((g) => g.items.map((a) => a.name)),
            }))}
          />
        ))}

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
