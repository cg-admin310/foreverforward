import { CaseFiles, DetectiveRank, OpenCase } from "@/components/lula/little/deck/case-files";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/mystery");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";
const STEPS: [string, string][] = [["Read what happened", "Something's strange, and somebody's getting blamed for it."], ["Go and look", "Three places, in any order. Each one gives you a clue."], ["Prove it", "Pick your two best clues. A guess won't close the case."]];

export default function MysteryRoomPage() {
  return (
    <div className="deck">
      <div className="case-room"><div className={wide}><OpenCase h="h1" /></div></div>
      <section className={`${wide} py-12 sm:py-16`} aria-labelledby="files">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 id="files" className="text-4xl sm:text-6xl">Case files</h2>
          <DetectiveRank />
        </div>
        <CaseFiles />
      </section>
      <section className="bg-[#22316a] py-14 sm:py-20" aria-labelledby="how">
        <div className={wide}>
          <h2 id="how" className="text-4xl sm:text-5xl">How to work a case</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map(([t, line], i) => <li key={t} className="flex gap-4"><span className="font-[family-name:var(--font-pop)] text-6xl font-bold leading-none text-[#ffc542]">{i + 1}</span><span><strong className="block text-2xl">{t}</strong><span className="mt-1 block text-lg leading-snug text-[#dbe3ff]">{line}</span></span></li>)}
          </ol>
        </div>
      </section>
    </div>
  );
}
