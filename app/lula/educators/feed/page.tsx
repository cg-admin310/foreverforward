import Link from "next/link";
import { redirect } from "next/navigation";
import { TestPosting } from "@/components/lula/educators/composer";
import { Feed } from "@/components/lula/educators/feed";
import { EducatorTabs } from "@/components/lula/educators/top";
import { SAMPLE } from "@/lib/lula/sample/mode";
import { samplePosts } from "@/lib/lula/sample/store";
import { getLulaPlayer } from "@/lib/lula/server";
import { getFollowing, getTutorFeed } from "@/lib/lula/tutors";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/educators/feed");

export default async function EducatorFeedPage() {
  const player = await getLulaPlayer();
  if (player?.school === "elementary") redirect("/lula/little/teachers");
  const [feed, following] = await Promise.all([getTutorFeed(undefined, player?.school ?? "teen"), player?.isMember ? getFollowing(player.memberId) : null]);
  return (
    <div className="mx-auto max-w-[96rem] px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
      <EducatorTabs now="feed" studio={!!player?.canTeach} />
      <div className="mb-10 mt-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="lula-shout text-6xl sm:text-8xl">The feed</h1>
          <p className="mt-3 max-w-xl text-xl leading-relaxed text-[var(--soft)]">Puzzles, tips and what our educators are up to. When you get to the end, you&apos;re done.</p>
        </div>
        {player?.canTeach && (
          <Link href="/lula/studio/post" className="lula-btn !min-h-14 text-lg">
            Write a post
          </Link>
        )}
      </div>
      {SAMPLE && feed.tutors.length > 0 && <TestPosting tutors={feed.tutors} waiting={samplePosts().filter((p) => p.status === "review")} />}
      <Feed {...feed} canCheer={!!player?.isMember} following={following} />
    </div>
  );
}
