import { SignInFirst } from "@/components/lula/sign-in-first";
import { Hub } from "@/components/lula/tracks/hub";
import { getLulaPlayer, getLulaWho, isSignedIn } from "@/lib/lula/server";
import { levelsFor } from "@/lib/lula/tracks/track";
import { pageMetadata } from "@/lib/seo/pages";
import "../../tracks.css";

export const metadata = pageMetadata("/lula/little/tracks");

export default async function LittleTracksPage() {
  if (!(await isSignedIn())) return <div className="mx-auto max-w-7xl px-4 pb-14 pt-9 sm:px-6"><h1 className="text-5xl sm:text-7xl">My tracks</h1><p className="mt-3 max-w-2xl text-xl">Reading, spelling and math, one short lesson a day, for 1st and 2nd grade. Pick 30, 60, 90 or 180 days.</p><SignInFirst little parent={(await getLulaWho()) === "parent"} what="track" /></div>;
  const levels = levelsFor((await getLulaPlayer())?.grade ?? null, "elementary").filter((l) => l !== "9");
  return <Hub little levels={levels.length ? levels : ["2"]} />;
}
