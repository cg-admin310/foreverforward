import Link from "next/link";
import { redirect } from "next/navigation";
import { FamilyHome } from "@/components/lula/family/home";
import { Levels } from "@/components/lula/family/levels";
import { ParentSetup } from "@/components/lula/family/setup";
import { loadFamily } from "@/lib/actions/lula-family";
import { loadFamilyRewards } from "@/lib/actions/lula-rewards";
import { loadFamilyTutoring } from "@/lib/actions/lula-tutoring-family";
import { getLulaPlayer } from "@/lib/lula/server";
import { getViewer } from "@/lib/network/access";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/family");

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ confirm?: string; invited?: string; kid?: string; tab?: string }> }) {
  const { confirm, invited, kid, tab } = await searchParams;
  const token = typeof confirm === "string" && /^[\w-]{20,64}$/.test(confirm) ? confirm : null;
  const [family, viewer, player, tutoring, rewards] = await Promise.all([loadFamily(), getViewer().catch(() => null), getLulaPlayer(), loadFamilyTutoring(), loadFamilyRewards()]);
  if (!viewer && token) redirect(`/lula/sign-in?confirm=${token}${invited ? "&invited=1" : ""}`);
  if (family)
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="lula-shout text-4xl sm:text-6xl">Your family.</h1>
        <div className="mt-6">
          <FamilyHome family={family} token={token} invited={!!invited} tutoring={tutoring} rewards={rewards} start={{ kid: Number(kid) || undefined, tab: typeof tab === "string" ? tab : undefined }} />
        </div>
      </div>
    );
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      {invited ? (
        <>
          <h1 className="lula-shout text-5xl sm:text-7xl">You&apos;re invited.</h1>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed text-[var(--soft)]">A parent wants you to stay involved with their kid on LULA. Set up your own account with the email the invite came to. Your invite will be waiting on your page.</p>
        </>
      ) : (
        <>
      <h1 className="lula-shout text-5xl sm:text-7xl"><span className="whitespace-nowrap">Grown-ups</span> go first.</h1>
      <p className="mt-5 max-w-2xl text-xl leading-relaxed text-[var(--soft)]">Most of LULA is open to every kid. The rest needs a parent or guardian to say yes, from their own account.</p>
      <Levels />
        </>
      )}
      {player && !player.canTeach ? (
        <p className="mt-12 rounded-2xl bg-[var(--panel)] p-6 text-lg">You&apos;re signed in with a kid&apos;s account. A parent or guardian should sign out first, then set up their own.</p>
      ) : (
        <section id="set-up" className="mt-14 max-w-3xl scroll-mt-32">
          <h2 className="lula-shout text-3xl sm:text-4xl">Set up your account</h2>
          {!viewer && (
            <p className="mt-3 text-lg text-[var(--soft)]">
              {invited ? "It's free." : "For parents and guardians."} Already have one?{" "}
              <Link href="/lula/sign-in" className="font-semibold text-white underline underline-offset-4">
                Sign in
              </Link>
            </p>
          )}
          <div className="mt-6">
            <ParentSetup invited={!!invited} signedInAs={viewer ? { name: viewer.member.full_name ?? "", email: viewer.member.email } : null} />
          </div>
        </section>
      )}
    </div>
  );
}
