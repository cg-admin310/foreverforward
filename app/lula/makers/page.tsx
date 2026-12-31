import { MakerList } from "@/components/lula/makers/list";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/makers");

export default function MakersPage() {
  return (
    <>
      <LulaTop title="They built it. You run it.">Seven Black inventors and engineers, and the things they figured out. Every one of them works.</LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <MakerList />
      </div>
    </>
  );
}
