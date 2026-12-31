import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LulaSignIn } from "@/components/lula/family/sign-in";
import { getLulaPlayer, getLulaWho } from "@/lib/lula/server";

export const metadata: Metadata = { title: "Sign in to LULA", robots: { index: false } };

export default async function LulaSignInPage({ searchParams }: { searchParams: Promise<{ confirm?: string; invited?: string }> }) {
  const { confirm, invited } = await searchParams;
  // The only place this page ever sends someone on to: the link from the confirm email.
  const next = typeof confirm === "string" && /^[\w-]{20,64}$/.test(confirm) ? `/lula/family?confirm=${confirm}${invited ? "&invited=1" : ""}` : null;
  const who = await getLulaWho();
  if (who !== "guest") redirect(who === "parent" ? next ?? "/lula/family" : (await getLulaPlayer())?.school === "elementary" ? "/lula/little/planet" : "/lula/base");
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="lula-shout text-5xl">Welcome back.</h1>
      {next && <p className="mt-4 text-lg text-[var(--soft)]">Sign in with the account you just made to confirm your email.</p>}
      <div className="mt-8">
        <LulaSignIn next={next} />
      </div>
    </div>
  );
}
