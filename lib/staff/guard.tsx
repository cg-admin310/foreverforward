import "server-only";
import Link from "next/link";
import { getStaffUser } from "@/lib/auth";
import { areaOf, canOpen, homeFor, menuFor } from "./areas";

/**
 * The layout for one staff area. Someone whose role doesn't include it sees a
 * short note instead of the page, and the page itself never runs.
 */
export function areaLayout(href: string) {
  return async function AreaLayout({ children }: { children: React.ReactNode }) {
    const staff = await getStaffUser();
    if (canOpen(staff.role, href)) return children;
    const home = homeFor(staff.role);
    const homeName = menuFor(staff.role)[0]?.items[0]?.name ?? "Home";
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-[#CBD2E3] bg-white p-8 text-center ff-light">
        <h1 className="text-xl font-bold text-[#0F1E45]">{areaOf(href)?.name ?? "This page"} isn&apos;t part of your role</h1>
        <p className="mt-2 text-[var(--ff-muted)]">If you need it for your work, ask an admin to add it.</p>
        <Link href={home} className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-[#F2A93B] px-5 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">
          Back to {homeName.toLowerCase() === "home" ? "home" : homeName}
        </Link>
      </div>
    );
  };
}
