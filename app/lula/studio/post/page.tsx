import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Composer, MyPosts } from "@/components/lula/educators/composer";
import { loadStudio } from "@/lib/actions/lula-tutors";

export const metadata: Metadata = { title: "Post", robots: { index: false } };

export default async function StudioPostPage() {
  const data = await loadStudio();
  if (!data) redirect("/lula/sign-in?next=/lula/studio/post");
  return (
    <>
      <h1 className="lula-shout mb-8 text-5xl sm:text-6xl">Post something</h1>
      {data.tutor ? (
        <Composer tutor={data.tutor} />
      ) : (
        <p className="text-xl">
          Set up{" "}
          <Link href="/lula/studio/me" className="font-bold underline underline-offset-4">
            your page
          </Link>{" "}
          first, so players know who&apos;s talking.
        </p>
      )}
      <MyPosts posts={data.posts} />
    </>
  );
}
