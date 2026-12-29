import { Explorer } from "@/components/lula/explore/explorer";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/explore");

export default function ExplorePage() {
  return (
    <>
      <LulaTop title="Take it apart" color="#6F9BFF" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div>
        <Explorer />
      </div>
      </div>
    </>
  );
}
