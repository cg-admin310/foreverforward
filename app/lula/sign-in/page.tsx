import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LulaSignIn } from "@/components/lula/family/sign-in";
import { getLulaPlayer, getLulaWho, isTeacher } from "@/lib/lula/server";

export const metadata: Metadata = { title: "Sign in to LULA", robots: { index: false } };

export default async function LulaSignInPage({ searchParams }: { searchParams: Promise<{ confirm?: string; invited?: string; next?: string }> }) {
  const { confirm, invited, next: to } = await searchParams;
  // The only places this page sends someone on to: the link from the confirm email, and a grown-up's own pages.
  const back = typeof to === "string" && /^\/lula\/(studio|family)(\/[\w-]+)*$/.test(to) ? to : null;
  const next = typeof confirm === "string" && /^[\w-]{20,64}$/.test(confirm) ? `/lula/family?confirm=${confirm}${invited ? "&invited=1" : ""}` : null;
  const who = await getLulaWho();
  if (who !== "guest") {
    const teacher = await isTeacher();
    // Only to a page that is theirs, so nobody goes around in a circle.
    const theirs = back && (back.startsWith("/lula/studio") ? teacher : who === "parent" || teacher) ? back : null;
    redirect(who === "parent" ? next ?? theirs ?? "/lula/family" : teacher ? next ?? theirs ?? "/lula/studio" : (await getLulaPlayer())?.school === "elementary" ? "/lula/little/planet" : "/lula/base");
  }
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="lula-shout text-5xl">Welcome back.</h1>
      {next && <p className="mt-4 text-lg text-[var(--soft)]">Sign in with the account you just made to confirm your email.</p>}
      <div className="mt-8">
        <LulaSignIn next={next} back={back} />
      </div>
    </div>
  );
}
