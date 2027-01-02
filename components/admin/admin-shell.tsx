"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/admin/sidebar";
import { Topbar } from "@/components/admin/topbar";
import { cn } from "@/lib/utils";

export interface WaitingTotal {
  count: number;
  urgent: boolean;
  /** Some lists couldn't be read, so the count may be short. */
  unread: boolean;
}

export function AdminShell({
  user,
  role,
  badges = {},
  waiting,
  children,
}: {
  user: { email: string; full_name?: string | null };
  role: string;
  /** What's waiting under each menu item, by its address. */
  badges?: Record<string, { count: number; urgent: boolean }>;
  waiting?: WaitingTotal;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // The phone menu is open only on the page it was opened from, so it closes itself when you get somewhere.
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const mobileMenuOpen = menuAt === pathname;
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F7FC] ff-light">
      <a href="#staff-main" className="skip-link">
        Skip to main content
      </a>
      {/* Sidebar - Desktop */}
      <div className="hidden lg:block">
        <Sidebar userRole={role} badges={badges} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {/* Sidebar - Mobile */}
      {mobileMenuOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMenuAt(null)} />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden">
            <Sidebar userRole={role} badges={badges} onNavigate={() => setMenuAt(null)} />
          </div>
        </>
      )}

      {/* Main content */}
      <div className={cn("transition-all duration-300", collapsed ? "lg:pl-16" : "lg:pl-64")}>
        <Topbar user={user} role={role} waiting={waiting} onMenuClick={() => setMenuAt(pathname)} />
        <main id="staff-main" tabIndex={-1} className="p-4 outline-none lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
