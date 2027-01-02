import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountPage } from "@/components/lula/family/account";
import { loadAccount } from "@/lib/actions/lula-account";
import { loadFamily } from "@/lib/actions/lula-family";
import { getViewer } from "@/lib/network/access";

export const metadata: Metadata = { title: "Your account on LULA", robots: { index: false } };

/** The grown-up's own account. Their kids are on the family page. */
export default async function FamilyAccountPage() {
  const [family, account, viewer] = await Promise.all([loadFamily(), loadAccount(), getViewer().catch(() => null)]);
  if (!viewer) redirect("/lula/sign-in?next=/lula/family/account");
  // Signed in, with no family account: a kid, or a grown-up who hasn't set one up. The family page says which.
  if (!family || !account) redirect("/lula/family");
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/lula/family" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
        Back to your family
      </Link>
      <h1 className="lula-shout mt-2 text-4xl sm:text-6xl">Your account.</h1>
      <p className="mt-3 max-w-2xl text-lg text-[var(--soft)]">This is about you. Each kid&apos;s sign-in name, password and switches are on their own page.</p>
      <div className="mt-6">
        <AccountPage
          name={family.name}
          email={family.email}
          phone={account.phone}
          verified={family.verified}
          weekly={family.weekly}
          kids={family.kids.map((k, i) => ({ n: i + 1, name: k.name, mine: k.role !== "see", made: k.role === "own" }))}
        />
      </div>
    </div>
  );
}
