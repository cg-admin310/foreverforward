"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Bot, Building2, Calendar, ChevronLeft, ChevronRight, Clock, Contact, CreditCard, FileText, Gift, GraduationCap, HardHat, Heart, Inbox, LayoutDashboard, LifeBuoy, LineChart, ListChecks, Mail, Network, PenLine, PieChart, Rocket, UserCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { homeFor, menuFor, ROLE_NAMES } from "@/lib/staff/areas";

// The menu itself, and who sees each item, is in lib/staff/areas.ts.
const ICONS: Record<string, React.ElementType> = {
  "/dashboard": LayoutDashboard,
  "/travis": Bot,
  "/leads": Contact,
  "/program-management/participants": Users,
  "/program-management/cohorts": GraduationCap,
  "/program-requests": UserCheck,
  "/teen-waitlist": ListChecks,
  "/learning-network/lula": Rocket,
  "/learning-network/lula/tutoring": Clock,
  "/learning-network/lula/rewards": Gift,
  "/learning-network": Network,
  "/learning-network/requests": Inbox,
  "/learning-network/outcomes": LineChart,
  "/clients": Building2,
  "/billing": CreditCard,
  "/signups": BarChart3,
  "/donations": Heart,
  "/events-admin": Calendar,
  "/reports": PieChart,
  "/resources": LifeBuoy,
  "/emails": Mail,
  "/documents": FileText,
  "/workforce": HardHat,
  "/courses": BookOpen,
  "/blog-manager": PenLine,
};

export function Sidebar({ userRole, badges = {}, collapsed = false, onToggle, onNavigate }: { userRole: string; /** What's waiting under each item. */ badges?: Record<string, { count: number; urgent: boolean }>; collapsed?: boolean; onToggle?: () => void; /** A link was tapped: the phone menu closes. */ onNavigate?: () => void }) {
  const pathname = usePathname();
  const groups = menuFor(userRole);
  // Only the closest match lights up: /learning-network/lula is LULA, not Partner sites.
  const current = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
  const home = homeFor(userRole);

  return (
    <aside className={cn("fixed left-0 top-0 z-50 flex h-full flex-col border-r border-[#1B2D5C] bg-[#0F1E45] transition-all duration-300 ff-dark", collapsed ? "w-16" : "w-64")}>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#1B2D5C] px-4">
        <Link href={home} onClick={onNavigate} className={cn("min-w-0 leading-tight", collapsed && "mx-auto")} aria-label="Forever Forward staff, home">
          {collapsed ? (
            <span className="text-xl font-bold text-[var(--ff-accent)]">FF</span>
          ) : (
            <>
              <span className="block truncate text-[17px] font-bold">
                <span className="text-[var(--ff-accent)]">Forever</span>
                <span className="text-white">Forward</span>
              </span>
              <span className="block text-xs font-medium text-white/50">Staff · {ROLE_NAMES[userRole] ?? userRole}</span>
            </>
          )}
        </Link>
        {onToggle && (
          <button type="button" onClick={onToggle} aria-label={collapsed ? "Open the menu wider" : "Make the menu narrow"} className={cn("rounded-lg p-1.5 text-white/60 transition-colors hover:bg-[#1B2D5C] hover:text-white", collapsed && "hidden")}>
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav aria-label="Staff" className="flex-1 space-y-5 overflow-y-auto p-3">
        {collapsed && onToggle && (
          <button type="button" onClick={onToggle} aria-label="Open the menu wider" className="mx-auto flex rounded-lg p-2 text-white/60 hover:bg-[#1B2D5C] hover:text-white">
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
        {groups.map((group) => (
          <div key={group.title || "top"}>
            {!collapsed && group.title && <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-white/40">{group.title}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICONS[item.href] ?? LayoutDashboard;
                const isActive = item.href === current;
                const badge = badges[item.href];
                const waitingWords = badge ? `${badge.count} waiting${badge.urgent ? ", some urgent" : ""}` : "";
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      title={collapsed ? (badge ? `${item.name}: ${waitingWords}` : item.name) : undefined}
                      className={cn("relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors", isActive ? "bg-[#F2A93B] text-[#0F1E45]" : "text-white/75 hover:bg-[#1B2D5C] hover:text-white", collapsed && "justify-center px-2")}
                    >
                      <Icon className="h-5 w-5 shrink-0" aria-hidden />
                      {!collapsed && <span className="min-w-0 flex-1">{item.name}</span>}
                      {badge && !collapsed && (
                        <span className={cn("flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums", badge.urgent ? "bg-[#C2362B] text-white" : isActive ? "bg-[#0F1E45] text-white" : "bg-white/15 text-white")}>
                          <span aria-hidden>{badge.count > 99 ? "99+" : badge.count}</span>
                          <span className="sr-only">{waitingWords}</span>
                        </span>
                      )}
                      {badge && collapsed && (
                        <span className={cn("absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0F1E45]", badge.urgent ? "bg-[#E5484D]" : "bg-[#F2A93B]")}>
                          <span className="sr-only">{waitingWords}</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {!groups.length && !collapsed && <p className="px-3 text-sm text-white/60">Nothing is set up for your role yet. Ask an admin.</p>}
      </nav>
    </aside>
  );
}
