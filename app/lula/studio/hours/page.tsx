import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Hours } from "@/components/lula/teach/hours";
import { NotYet } from "@/components/lula/teach/not-yet";
import { loadTeaching } from "@/lib/actions/lula-tutoring";
import { getLulaPlayer } from "@/lib/lula/server";

export const metadata: Metadata = { title: "Your hours", robots: { index: false } };

export default async function HoursPage() {
  if (!(await getLulaPlayer())?.canTeach) redirect("/lula/sign-in?next=/lula/studio/hours");
  const d = await loadTeaching();
  return (
    <>
      <h1 className="lula-shout mb-8 text-5xl sm:text-6xl">Your hours</h1>
      {d ? <Hours d={d} /> : <NotYet title="Set up your page first" line="Your hours start counting with your first session. That takes a page of your own." />}
    </>
  );
}
