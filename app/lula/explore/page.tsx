import { Explorer } from "@/components/lula/explore/explorer";
import { Needs3D } from "@/components/lula/needs-3d";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/explore");

export default function ExplorePage() {
  return (
    <>
      <LulaTop title="Take it apart">Five real machines. Pull them open, then see if you can make them work.</LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div>
        <Needs3D>
          <Explorer />
        </Needs3D>
      </div>
      </div>
    </>
  );
}
