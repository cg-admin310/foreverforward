import Link from "next/link";
import { ClassCards } from "@/components/lula/little/class-cards";
import { NextSession } from "@/components/lula/next-session";
import { loadKidTutoring } from "@/lib/actions/lula-tutoring-family";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { orgOf } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/classes");

export default async function LittleClassesPage() {
  const [directory, player, tutoring] = await Promise.all([getNetworkDirectory(), getLulaPlayer(), loadKidTutoring()]);
  const org = orgOf("elementary");
  const taught = directory.courses.filter((c) => c.orgSlug === org);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-5xl sm:text-7xl">What do you want to know?</h1>
      <p className="mb-9 mt-3 max-w-2xl text-xl">Three lessons in every class. Each one takes about five minutes.</p>
      {tutoring && <NextSession {...tutoring} />}
      <ClassCards />
      <section className="mt-14" aria-labelledby="live">
        <h2 id="live" className="text-3xl sm:text-5xl">
          With a teacher
        </h2>
        {taught.length > 0 ? (
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {taught.map((c) => (
              <li key={c.offeringId}>
                <Link href={player?.inClasses ? `/network/${org}/courses` : "/lula/family"} className="little-card flex h-full flex-col p-6">
                  <span className="font-[family-name:var(--font-pop)] text-2xl font-bold">{c.title}</span>
                  {c.summary && <span className="mt-2 text-lg">{c.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 max-w-2xl text-xl">
            Some kids learn with a real teacher here too. A grown-up sets that up.{" "}
            <Link href="/lula/family" className="font-bold underline underline-offset-4">
              Show your grown-up
            </Link>
          </p>
        )}
        {player?.inClasses && (
          <Link href={`/network/${org}/home`} className="little-btn mt-6">
            Go to my classes
          </Link>
        )}
      </section>
    </div>
  );
}
