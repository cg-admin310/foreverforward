import Link from "next/link";
import { Maker } from "@/components/lula/make/maker";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/make");

export default function MakePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">Game Lab.</h1>
      <p className="mb-9 mt-4 max-w-2xl text-lg text-[var(--soft)]">
        Paint a level, set the rules, and play it right away. Never made one?{" "}
        <Link href="/lula/learn/make-game" className="font-semibold text-white underline underline-offset-4">
          Start with the course
        </Link>
        .
      </p>
      <Maker />
    </div>
  );
}
