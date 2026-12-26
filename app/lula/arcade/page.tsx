import Link from "next/link";
import { Arcade } from "@/components/lula/arcade";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/arcade");

export default function ArcadePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">The arcade.</h1>
      <p className="mb-10 mt-4 max-w-2xl text-lg text-[var(--soft)]">
        Want to play with a friend? Meet up in{" "}
        <Link href="/lula/center" className="font-semibold text-white underline underline-offset-4">
          the Center
        </Link>{" "}
        and start one together.
      </p>
      <Arcade />
    </div>
  );
}
