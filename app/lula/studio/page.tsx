import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Studio } from "@/components/lula/studio";
import { Growth } from "@/components/lula/growth";
import { courseGrowth } from "@/lib/actions/lula-courses";
import { WriteHome } from "@/components/lula/write-home";
import { myStudents } from "@/lib/actions/lula-notes";
import { loadStudio } from "@/lib/actions/lula-tutors";

export const metadata: Metadata = { title: "Lula studio", robots: { index: false } };

export default async function StudioPage() {
  const data = await loadStudio();
  if (!data) redirect("/lula/sign-in");
  const [students, rows] = await Promise.all([myStudents(), courseGrowth()]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="lula-shout text-5xl sm:text-6xl">Your studio</h1>
        <div className="flex flex-wrap gap-3">
          {data.tutor?.status === "approved" && (
            <Link href={`/lula/tutors/${data.tutor.slug}`} className="lula-btn lula-btn-quiet">
              See your page
            </Link>
          )}
          <Link href="/lula/studio/course" className="lula-btn">
            Make a course
          </Link>
        </div>
      </div>
      <Studio key={data.tutor?.status ?? "new"} {...data} />
      <WriteHome students={students} />
      <Growth rows={rows} />
    </div>
  );
}
