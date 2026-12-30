import Image from "next/image";
import { SayButton } from "@/components/lula/little/say-button";
import { Heroes } from "@/components/lula/little/sync/heroes";
import { Jobs } from "@/components/lula/little/sync/jobs";
import { BuildWords, PartsFlat, PartSpot, PartTray } from "@/components/lula/little/sync/parts";
import { Portal } from "@/components/lula/little/sync/portal";
import { Together } from "@/components/lula/little/sync/together";
import { Trip } from "@/components/lula/little/sync/trip";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/full-sync");

// One trip through the sky city. Each [data-part] is a place with its own sky,
// and the 3D world behind them (components/lula/little/sync/world.tsx) follows along.
export default function FullSyncPage() {
  return (
    <Trip>
      <section data-part className="sync-part sync-a !pt-8 sm:!pt-10" aria-label="The crew">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="flex justify-center">
            <Image src="/images/lula/full-sync-logo.png" unoptimized priority width={852} height={430} alt="Full Sync" className="sync-logo" />
          </h1>
          <p className="sync-lead mx-auto mb-2 mt-4 flex w-fit max-w-2xl items-center justify-center gap-4 text-center text-xl font-bold leading-snug sm:text-2xl">
            Four kids. One city in the sky. When something breaks, they fix it.
            <SayButton text="Four kids. One city in the sky. When something breaks, they fix it. Tap a kid to turn on their armor!" label="Read this to me" />
          </p>
          <Heroes />
        </div>
        <PartSpot n={0} className="left-[7%] bottom-5" />
        <PartSpot n={1} className="right-[6%] top-[9%]" />
      </section>

      <section data-part className="sync-part sync-b" aria-labelledby="drops">
        <div className="sync-in mx-auto max-w-6xl px-4 sm:px-6">
          <Portal />
        </div>
        <PartSpot n={2} className="left-[6%] bottom-10" />
        <PartSpot n={3} className="right-[4%] top-[12%]" />
      </section>

      <section data-part className="sync-part sync-c" aria-labelledby="jobs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="sync-plate sync-in">
            <h2 id="jobs" className="text-5xl sm:text-7xl">
              People really do this
            </h2>
            <p className="mt-3 text-xl sm:text-2xl">These are real jobs. Try a tiny piece of each one.</p>
          </div>
          <Jobs />
        </div>
        <PartSpot n={4} className="left-[5%] top-14" />
        <PartSpot n={5} className="right-[2%] top-[47%]" />
      </section>

      <section data-part className="sync-part sync-d" aria-labelledby="together">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="sync-plate sync-in">
            <h2 id="together" className="text-5xl sm:text-7xl">
              Grab your grown-up
            </h2>
            <p className="mt-3 text-xl sm:text-2xl">These all take two. Nothing to buy.</p>
          </div>
          <Together />
        </div>
        <PartSpot n={6} className="left-[9%] top-14" />
        <PartSpot n={7} className="right-[5%] bottom-[10%]" />
      </section>

      <section data-part id="city" className="sync-part sync-e" aria-labelledby="city-title">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <div className="sync-plate is-dark sync-in max-w-4xl">
            <BuildWords />
          </div>
          <PartsFlat />
        </div>
        <PartSpot n={8} className="left-[10%] top-14" />
        <PartSpot n={9} className="right-[9%] bottom-[34%]" />
      </section>
      <PartTray />
    </Trip>
  );
}
