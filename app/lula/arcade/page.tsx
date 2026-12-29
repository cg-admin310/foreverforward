import Link from "next/link";
import { Arcade } from "@/components/lula/arcade";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/arcade");

export default function ArcadePage() {
  return (
    <>
      <LulaTop title="The arcade" color="#FF4D3D">
        Want to play with a friend? Meet up in{" "}
        <Link href="/lula/center" className="font-semibold underline underline-offset-4">
          the Center
        </Link>{" "}
        and start one together.
      </LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <Arcade />
      </div>
    </>
  );
}
