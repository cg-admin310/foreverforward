import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

// Shared pieces for the pages that sort visitors: /families, /adults,
// /get-started and /sign-in.

/** The navy band at the top. */
export function DoorsHero({ title, gold, body, children }: { title: string; gold: string; body: string; children?: React.ReactNode }) {
  return (
    <section className="bg-[#0F1E45] pb-14 pt-28 ff-dark sm:pb-20 sm:pt-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-[1.02] tracking-tight text-[#F5F7FC] sm:text-6xl">
          {title} <span className="text-[#F2A93B]">{gold}</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">{body}</p>
        {children}
      </div>
    </section>
  );
}

/** A card with a photo, and the whole card is the link. */
export function PhotoDoor({ href, image, who, name, line }: { href: string; image: string; who: string; name: string; line: string }) {
  return (
    <Link href={href} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#CBD2E3] bg-white ff-light hover:border-[#0F1E45]">
      <span className="relative block aspect-[16/9] bg-[#E4E9F4]">
        <Image src={image} alt="" fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover" />
      </span>
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="text-sm text-[#4A5677]">{who}</span>
        <span className="mt-1 text-xl font-bold text-[#0F1E45] underline-offset-4 group-hover:underline">{name}</span>
        <span className="mt-2 leading-relaxed text-[#33405F]">{line}</span>
      </span>
    </Link>
  );
}

/** A plain list of links, each with one line saying what it is. */
export function LinkRows({ links }: { links: readonly { href: string; name: string; line: string }[] }) {
  return (
    <ul className="divide-y divide-[#CBD2E3] border-y border-[#CBD2E3]">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="group flex items-center justify-between gap-6 py-4">
            <span>
              <span className="block text-lg font-bold text-[#0F1E45] underline-offset-4 group-hover:underline">{l.name}</span>
              <span className="mt-0.5 block text-[#4A5677]">{l.line}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#0F1E45]" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
