import { Explorer } from "@/components/lula/explore/explorer";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/explore");

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">Take it apart.</h1>
      <div className="mt-8">
        <Explorer />
      </div>
    </div>
  );
}
