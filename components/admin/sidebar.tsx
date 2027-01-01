"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Mail,
  CreditCard,
  Briefcase,
  Calendar,
  BookOpen,
  Heart,
  BarChart3,
  Settings,
  Bot,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  ListChecks,
  Network,
  Contact,
  Building2,
  Users,
  GraduationCap,
  Rocket,
  Clock,
  Gift,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles?: string[];
  hidden?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["super_admin", "sales_lead", "event_coordinator"] },
      { name: "Cases and Travis", href: "/travis", icon: Bot, roles: ["super_admin", "case_worker"] },
    ],
  },
  {
    title: "People",
    items: [
      { name: "Leads", href: "/leads", icon: Contact, roles: ["super_admin", "sales_lead", "case_worker"] },
      { name: "Participants", href: "/program-management/participants", icon: Users, roles: ["super_admin", "case_worker"] },
      { name: "Cohorts", href: "/program-management/cohorts", icon: GraduationCap, roles: ["super_admin", "case_worker"] },
      { name: "Client organizations", href: "/clients", icon: Building2, roles: ["super_admin", "sales_lead"] },
    ],
  },
  {
    title: "LULA",
    items: [
      { name: "LULA desk", href: "/learning-network/lula", icon: Rocket, roles: ["super_admin", "case_worker"] },
      { name: "Tutoring", href: "/learning-network/lula/tutoring", icon: Clock, roles: ["super_admin", "case_worker"] },
      { name: "Rewards", href: "/learning-network/lula/rewards", icon: Gift, roles: ["super_admin", "case_worker"] },
    ],
  },
  {
    title: "Learning",
    items: [
      { name: "Courses", href: "/courses", icon: BookOpen, roles: ["super_admin", "case_worker"] },
      { name: "Program Requests", href: "/program-requests", icon: UserCheck, roles: ["super_admin", "case_worker"] },
      { name: "Teen waiting list", href: "/teen-waitlist", icon: ListChecks, roles: ["super_admin", "case_worker"] },
      { name: "Learning Network", href: "/learning-network", icon: Network, roles: ["super_admin", "case_worker"] },
    ],
  },
  {
    title: "Operations",
    items: [
      { name: "Documents", href: "/documents", icon: FileText, hidden: true },
      { name: "Emails", href: "/emails", icon: Mail, hidden: true },
    ],
  },
  {
    title: "Finance",
    items: [
      { name: "Billing", href: "/billing", icon: CreditCard, roles: ["super_admin", "sales_lead"] },
      { name: "Donations", href: "/donations", icon: Heart, roles: ["super_admin"] },
    ],
  },
  {
    title: "Resources",
    items: [
      { name: "Workforce", href: "/workforce", icon: Briefcase, roles: ["super_admin", "sales_lead"], hidden: true },
      { name: "Events", href: "/events-admin", icon: Calendar, roles: ["super_admin", "event_coordinator"] },
      { name: "Resources", href: "/resources", icon: FolderOpen, hidden: true },
    ],
  },
  {
    title: "Content",
    items: [
      { name: "Blog Manager", href: "/blog-manager", icon: BookOpen, roles: ["super_admin"], hidden: true },
    ],
  },
  {
    title: "Analytics",
    items: [
      { name: "Sign-ups", href: "/signups", icon: BarChart3, roles: ["super_admin", "sales_lead"] },
      { name: "Reports", href: "/reports", icon: BarChart3, roles: ["super_admin", "sales_lead", "case_worker"], hidden: true },
    ],
  },
  {
    title: "System",
    items: [
      { name: "Settings", href: "/settings", icon: Settings, roles: ["super_admin"] },
    ],
  },
];

interface SidebarProps {
  userRole?: string;
}

export function Sidebar({ userRole = "super_admin" }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const filteredNavigation = navigation.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.hidden && (!item.roles || item.roles.includes(userRole))
    ),
  })).filter((group) => group.items.length > 0);

  // Only the closest match lights up: /learning-network/lula is LULA, not Learning Network.
  const current = filteredNavigation
    .flatMap((group) => group.items.map((item) => item.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full bg-[#0F1E45] ff-dark border-r border-[#1B2D5C] z-50 transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#1B2D5C]">
        {!collapsed && (
          <Link href={userRole === "case_worker" ? "/travis" : "/dashboard"} className="flex items-center gap-2">
            <span className="text-xl font-bold">
              <span className="text-[var(--ff-accent)]">FF</span>
              <span className="text-white ml-1">Admin</span>
            </span>
          </Link>
        )}
        {collapsed && (
          <Link href={userRole === "case_worker" ? "/travis" : "/dashboard"} className="mx-auto">
            <span className="text-xl font-bold text-[var(--ff-accent)]">FF</span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-[#1B2D5C] transition-colors",
            collapsed && "mx-auto"
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-6 overflow-y-auto h-[calc(100vh-4rem)]">
        {filteredNavigation.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="px-3 mb-2 text-xs font-semibold text-white/40 uppercase tracking-wider">
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const isActive = item.href === current;
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                        isActive
                          ? "bg-[#F2A93B] text-[#0F1E45]"
                          : "text-white/70 hover:text-white hover:bg-[#1B2D5C]",
                        collapsed && "justify-center px-2"
                      )}
                      title={collapsed ? item.name : undefined}
                    >
                      <item.icon className={cn("h-5 w-5 shrink-0", isActive && "text-[#0F1E45]")} />
                      {!collapsed && <span>{item.name}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
