import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotYet } from "@/components/lula/teach/not-yet";
import { Students } from "@/components/lula/teach/students";
import { loadTeaching } from "@/lib/actions/lula-tutoring";
import { getLulaPlayer } from "@/lib/lula/server";

export const metadata: Metadata = { title: "Your students", robots: { index: false } };

export default async function StudentsPage() {
  if (!(await getLulaPlayer())?.canTeach) redirect("/lula/sign-in?next=/lula/studio/students");
  const d = await loadTeaching();
  return (
    <>
      <h1 className="lula-shout mb-8 text-5xl sm:text-6xl">Your students</h1>
      {d?.status === "approved" ? (
        <Students d={d} />
      ) : d ? (
        <NotYet title="Students open once you're approved" line="Forever Forward reads your page and runs your background check first. We'll email you when it's done." href="/lula/studio" button="See what's left" />
      ) : (
        <NotYet title="Set up your page first" line="Families pick an educator from their page. Once yours is approved, your students show up here." />
      )}
    </>
  );
}
