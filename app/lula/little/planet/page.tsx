import { MyPlanet } from "@/components/lula/planet/my-planet";
import { SignInFirst } from "@/components/lula/sign-in-first";
import { getLulaWho, isSignedIn } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/planet");

export default async function LittlePlanetPage() {
  const open = await isSignedIn();
  return (
    <div className="day-sky">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-5xl sm:text-7xl">My planet</h1>
        {open ? (
          <>
            <p className="mb-8 mt-3 max-w-2xl text-xl">There&apos;s a light inside it. Tap it to say hi! When you learn something, it grows.</p>
            <MyPlanet little />
          </>
        ) : (
          <SignInFirst little parent={(await getLulaWho()) === "parent"} />
        )}
      </div>
    </div>
  );
}
