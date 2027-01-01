import { AreaTabs } from "@/components/admin/area-tabs";
import { areaLayout } from "@/lib/staff/guard";

const Guard = areaLayout("/program-management");

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Guard>
      <AreaTabs />
      {children}
    </Guard>
  );
}
