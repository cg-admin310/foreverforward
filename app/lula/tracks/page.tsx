import { SignInFirst } from "@/components/lula/sign-in-first";
import { Hub } from "@/components/lula/tracks/hub";
import { getLulaPlayer, getLulaWho, isSignedIn } from "@/lib/lula/server";
import { levelsFor } from "@/lib/lula/tracks/track";
import { pageMetadata } from "@/lib/seo/pages";
import "../tracks.css";

export const metadata = pageMetadata("/lula/tracks");

export default async function TracksPage() {
  if (!(await isSignedIn())) return <><div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6"><h1 className="lula-shout text-5xl sm:text-7xl">Tracks</h1><p className="mt-3 max-w-2xl text-xl">9th grade reading, spelling and math. One short lesson a day, for 30, 60, 90 or 180 days.</p></div><SignInFirst parent={(await getLulaWho()) === "parent"} what="track" /></>;
  const p = await getLulaPlayer();
  return <Hub little={false} levels={levelsFor(p?.grade ?? null, p?.school ?? "high").filter((l) => l === "9")} />;
}
