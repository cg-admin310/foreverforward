import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MakerList } from "@/components/lula/makers/list";
import { MakerMachine } from "@/components/lula/makers/machine";
import { EXHIBITS, maker, makerHref } from "@/lib/lula/museum";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => EXHIBITS.map((e) => ({ id: e.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = maker((await params).id);
  if (!e) return {};
  return generateSiteMetadata({ title: `${e.name}: ${e.title}`, description: `Run ${e.name}'s idea yourself, then read the true story. ${e.skill}. Free for middle and high school. Try it with no sign-in.`, path: makerHref(e) });
}

export default async function MakerPage({ params }: Props) {
  const e = maker((await params).id);
  if (!e) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid items-start gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="lg:order-2 lg:sticky lg:top-24">
          <h1 className="lula-shout text-4xl sm:text-6xl">{e.title}</h1>
          <p className="mt-4 text-xl font-bold leading-snug text-[var(--gold)]">{e.goal}</p>
          <div className="mt-8 hidden lg:block">
            <Story id={e.id} />
          </div>
        </div>
        <div className="mx-auto w-full max-w-xl lg:order-1 lg:max-w-none">
          <MakerMachine key={e.id} id={e.id} />
        </div>
        <div className="lg:hidden">
          <Story id={e.id} />
        </div>
      </div>
      <h2 className="lula-shout mb-6 mt-16 text-3xl sm:text-4xl">Run another one</h2>
      <MakerList not={e.id} />
    </div>
  );
}

function Story({ id }: { id: string }) {
  const e = maker(id)!;
  return (
    <>
      <h2 className="text-2xl font-extrabold">{e.name}</h2>
      <p className="mt-2 text-lg leading-relaxed">{e.story}</p>
      <p className="mt-5 text-lg font-bold">{e.think}</p>
      <p className="mt-5 text-[var(--soft)]">
        {e.honest} Read more:{" "}
        <a href={e.source.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
          {e.source.name}
        </a>
        .
      </p>
    </>
  );
}
