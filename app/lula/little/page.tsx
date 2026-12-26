import Link from "next/link";
import { Hill } from "@/components/lula/little/hill";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little");

export default function LittlePage() {
  return (
    <>
      <Hill />
      <section className="mx-auto max-w-6xl px-4 py-12 text-lg leading-relaxed sm:px-6">
        <h2 className="text-2xl font-bold">For the grown-up next to them</h2>
        <p className="mt-2 max-w-3xl">
          Six short games for kindergarten to 5th grade. Everything can be read out loud, nothing is timed, and nobody loses. It gets a little harder when they&apos;re right and easier when they&apos;re not. No sign-in and no ads.{" "}
          <Link href="/lula/grown-ups" className="font-bold underline underline-offset-4">
            How Lula works
          </Link>
        </p>
      </section>
    </>
  );
}
