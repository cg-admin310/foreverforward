import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Hours } from "@/components/lula/teach/hours";
import { loadTeaching } from "@/lib/actions/lula-tutoring";

export const metadata: Metadata = { title: "Your hours", robots: { index: false } };

export default async function HoursPage() {
  const d = await loadTeaching();
  if (!d) redirect("/lula/studio");
  return (
    <>
      <h1 className="lula-shout mb-8 text-5xl sm:text-6xl">Your hours</h1>
      <Hours d={d} />
    </>
  );
}
