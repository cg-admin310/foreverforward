import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Students } from "@/components/lula/teach/students";
import { loadTeaching } from "@/lib/actions/lula-tutoring";

export const metadata: Metadata = { title: "Your students", robots: { index: false } };

export default async function StudentsPage() {
  const d = await loadTeaching();
  if (d?.status !== "approved") redirect("/lula/studio");
  return (
    <>
      <h1 className="lula-shout mb-8 text-5xl sm:text-6xl">Your students</h1>
      <Students d={d} />
    </>
  );
}
