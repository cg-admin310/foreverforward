import { WonderList } from "@/components/lula/wonder/list";
import { LulaTop } from "@/components/lula/top";
import { getSchool } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/wonder");

export default async function WonderPage() {
  return (
    <>
      <LulaTop title="What are you wondering?">Pick a question. Take a guess, try it out, and find out if you were right.</LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <WonderList first={await getSchool()} />
      </div>
    </>
  );
}
