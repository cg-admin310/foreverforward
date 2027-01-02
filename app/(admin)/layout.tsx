import { getStaffUser } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { getWaiting, menuBadges } from "@/lib/staff/queue";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Requires an authenticated staff user; redirects to /login otherwise.
  const staff = await getStaffUser();
  // What's waiting, beside each menu item. It is read when a page loads or something is saved,
  // not on every click, so the Home page is the one to trust for the latest.
  const waiting = await getWaiting(staff);

  return (
    <AdminShell
      user={{ email: staff.email, full_name: staff.full_name }}
      role={staff.role}
      badges={menuBadges(staff.role, waiting.rows)}
      waiting={{ count: waiting.rows.reduce((sum, w) => sum + w.count, 0), urgent: waiting.rows.some((w) => w.urgent), unread: waiting.unread.length > 0 }}
    >
      {children}
    </AdminShell>
  );
}
