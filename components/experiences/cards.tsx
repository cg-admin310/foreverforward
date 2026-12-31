import Link from "next/link";
import { ExperienceArt } from "@/components/experiences/art";
import { EXPERIENCES, experienceHref } from "@/lib/data/experiences";

/** The three programs we bring out, side by side. */
export function ExperienceCards({ skip }: { skip?: string }) {
  const list = EXPERIENCES.filter((e) => e.slug !== skip);
  return (
    <ul className={`grid gap-5 ${list.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
      {list.map((e) => (
        <li key={e.slug}>
          <Link href={experienceHref(e)} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#CBD2E3] bg-white ff-light hover:border-[#0F1E45]">
            <ExperienceArt id={e.id} className="aspect-[4/3]" />
            <span className="flex flex-1 flex-col p-5 sm:p-6">
              <span className="text-sm text-[#4A5677]">{e.who}</span>
              <span className="mt-1 text-xl font-bold text-[#0F1E45] underline-offset-4 group-hover:underline">{e.name}</span>
              <span className="mt-2 leading-relaxed text-[#33405F]">{e.line}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
