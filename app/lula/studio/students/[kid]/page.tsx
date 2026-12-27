import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudentView } from "@/components/lula/teach/student";
import { loadStudent } from "@/lib/actions/lula-tutoring";
import { tutorMe } from "@/lib/lula/tutoring";

export const metadata: Metadata = { title: "Your student", robots: { index: false } };

export default async function StudentPage({ params }: { params: Promise<{ kid: string }> }) {
  const [page, me] = await Promise.all([loadStudent((await params).kid), tutorMe()]);
  if (!page || !me) notFound();
  return <StudentView page={page} places={[...(me.tutor.meet_link ? (["video"] as const) : []), ...(me.tutor.meet_place ? (["in_person"] as const) : [])]} />;
}
