import Link from "next/link";
import { Maker } from "@/components/lula/make/maker";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/make");

export default function MakePage() {
  return (
    <>
      <LulaTop title="Game Lab" color="#FF8FC0">
        Paint a level, set the rules, and play it right away. Never made one?{" "}
        <Link href="/lula/learn/make-game" className="font-semibold underline underline-offset-4">
          Start with the course
        </Link>
        .
      </LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <Maker />
      </div>
    </>
  );
}
