"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronDown,
  Settings,
  LogOut,
  Menu,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { areaOf, ROLE_NAMES } from "@/lib/staff/areas";
import { cn } from "@/lib/utils";

interface TopbarProps {
  user?: {
    email: string;
    full_name?: string | null;
  };
  role?: string;
  /** Everything waiting on this person. It links to Home, where the list is. */
  waiting?: { count: number; urgent: boolean; unread: boolean };
  onMenuClick?: () => void;
}

export function Topbar({ user, role, waiting, onMenuClick }: TopbarProps) {
  const router = useRouter();
  // Where you are, for pages deep inside an area and for the phone, where the menu is closed.
  const pathname = usePathname();
  const area = areaOf(pathname);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="h-16 bg-white ff-light border-b border-[#CBD2E3] flex items-center justify-between px-4 lg:px-6">
      {/* Left side */}
      <div className="flex items-center gap-4">
        {/* Mobile menu button */}
        <button
          onClick={onMenuClick}
          aria-label="Open menu"
          className="lg:hidden p-2 rounded-lg hover:bg-[#ECEFF7] transition-colors"
        >
          <Menu className="h-5 w-5 text-[var(--ff-muted)]" />
        </button>
        {area && (
          <p className="text-sm font-semibold text-[var(--ff-muted)]">
            {area.group ? <span className="max-sm:hidden">{area.group} / </span> : null}
            <span className="text-[#0F1E45]">{area.name}</span>
          </p>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        {waiting && (waiting.count > 0 || waiting.unread) && pathname !== "/dashboard" && (
          <Link
            href="/dashboard"
            className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors", waiting.urgent ? "bg-[#FDECEC] text-[#B42318] hover:bg-[#FBD9D9]" : "bg-[#FEF4E2] text-[#8A5A00] hover:bg-[#FCE7C2]")}
          >
            {waiting.urgent && <AlertTriangle className="h-4 w-4" aria-hidden />}
            {waiting.count > 0 ? (
              <>
                <span className="tabular-nums">{waiting.count}</span> waiting<span className="max-sm:hidden"> on you</span>
              </>
            ) : (
              "Couldn't check what's waiting"
            )}
          </Link>
        )}
        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
            }}
            className="flex items-center gap-2 p-2 rounded-lg hover:bg-[#ECEFF7] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#F2A93B] flex items-center justify-center text-[#0F1E45] font-semibold text-sm">
              {user?.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
            </div>
            <span className="hidden sm:block text-sm font-medium text-[#0F1E45]">
              {user?.full_name || user?.email?.split("@")[0] || "User"}
            </span>
            <ChevronDown className="h-4 w-4 text-[var(--ff-subtle)]" />
          </button>

          {/* User dropdown */}
          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white ff-light rounded-xl shadow-lg border border-[#CBD2E3] overflow-hidden z-50">
              <div className="p-4 border-b border-[#CBD2E3]">
                <p className="font-medium text-[#0F1E45]">
                  {user?.full_name || "User"}
                </p>
                <p className="text-sm text-[var(--ff-subtle)]">{user?.email}</p>
                {role && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--ff-subtle)]">{ROLE_NAMES[role] ?? role}</p>}
              </div>
              <div className="p-2">
                <Link
                  href="/settings"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--ff-muted)] hover:bg-[#ECEFF7] transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  Settings and team
                </Link>
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
