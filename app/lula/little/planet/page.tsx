import { PlanetHome } from "@/components/lula/planet/planet-home";
import { SignOutCard } from "@/components/lula/sign-out";
import { SignInFirst } from "@/components/lula/sign-in-first";
import { getLulaPlayer, getLulaWho, isBigKid, isSignedIn } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/planet");

/** A kid's own dashboard. It's only in the menu once they're signed in. */
export default async function LittlePlanetPage() {
  if (await isSignedIn()) {
    const [big, player] = await Promise.all([isBigKid(), getLulaPlayer()]);
    // Tracks are 1st and 2nd grade work. A 3rd grader can use them to catch up.
    return (
      <>
        <PlanetHome big={big} tracks={(player?.grade ?? 0) <= 3} />
        {player && (
          <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
            <SignOutCard little />
          </div>
        )}
      </>
    );
  }
  return (
    <div className="day-sky">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-5xl sm:text-7xl">My Planet</h1>
        <SignInFirst little parent={(await getLulaWho()) === "parent"} />
      </div>
    </div>
  );
}
