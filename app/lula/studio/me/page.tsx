import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Studio } from "@/components/lula/studio";
import { loadStudio } from "@/lib/actions/lula-tutors";

export const metadata: Metadata = { title: "My page", robots: { index: false } };

export default async function MyPage() {
  const data = await loadStudio();
  if (!data) redirect("/lula/sign-in?next=/lula/studio/me");
  return (
    <>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="lula-shout text-5xl sm:text-6xl">My page</h1>
        {data.tutor?.status === "approved" && (
          <Link href={`/lula/educators/${data.tutor.slug}`} className="lula-btn lula-btn-quiet">
            See it like kids do
          </Link>
        )}
      </div>
      <Studio key={data.tutor?.status ?? "new"} tutor={data.tutor} videos={data.videos} />
      <p className="mt-10 border-t border-[var(--line)] pt-6 text-lg text-[var(--soft)]">
        Your sign-in:{" "}
        <Link href="/network/lula/forgot-password" className="font-semibold text-white underline underline-offset-4">
          change my password
        </Link>
      </p>
    </>
  );
}
