// Shared building blocks for the main site's pages. Quiet on purpose: one
// headline, one next step, and a picture that shows the thing.

import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const WRAP = "mx-auto max-w-6xl px-5 sm:px-6 lg:px-8";
export const H2 = "text-balance text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl";
export const H2_LIGHT = "text-balance text-3xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-4xl";
export const TEXT_LINK = "font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]";
export const TEXT_LINK_LIGHT = "font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:text-[#FFC85C]";

/** The gold button: the one thing we'd like them to do. */
export function GoldLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-12 items-center justify-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]", className)}>
      {children}
    </Link>
  );
}

/** The navy button, for light sections. */
export function NavyLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F1E45] px-6 font-semibold text-white ff-dark hover:bg-[#1B2D5C]", className)}>
      {children}
    </Link>
  );
}

/** The top of a page: headline, a few plain words, buttons, and a picture or anything else beside it. */
export function PageHero({ title, body, actions, media, children }: { title: string; body: string; actions?: React.ReactNode; media?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="bg-[#0F1E45] pb-14 pt-28 ff-dark sm:pb-20 sm:pt-36">
      <div className={cn(WRAP, media && "grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14")}>
        <div>
          <h1 className={cn("text-balance text-4xl font-extrabold leading-[1.02] tracking-tight text-[#F5F7FC]", media ? "sm:text-5xl lg:text-6xl" : "max-w-4xl sm:text-6xl")}>{title}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">{body}</p>
          {actions && <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>}
          {children}
        </div>
        {media}
      </div>
    </section>
  );
}

/** A photo for the side of a PageHero. */
export function HeroPhoto({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#1B2D5C]">
      <Image src={src} alt={alt} fill priority sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" />
    </div>
  );
}

export function CheckList({ items, className }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={cn("grid gap-3", className)}>
      {items.map((t) => (
        <li key={t} className="flex gap-3 leading-relaxed text-[#33405F]">
          <Check className="mt-1 h-5 w-5 shrink-0 text-[#8A5300]" aria-hidden />
          {t}
        </li>
      ))}
    </ul>
  );
}

/** Steps that really happen in order. */
export function StepList({ steps }: { steps: readonly { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="border-t-2 border-[#0F1E45] pt-4">
          <p className="text-lg font-bold text-[#0F1E45]">
            {i + 1}. {s.title}
          </p>
          <p className="mt-2 leading-relaxed text-[#4A5677]">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function Questions({ items }: { items: readonly { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-[#CBD2E3] border-y border-[#CBD2E3]">
      {items.map((f) => (
        <details key={f.q} className="group py-1">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold text-[#0F1E45] [&::-webkit-details-marker]:hidden">
            {f.q}
            <span aria-hidden className="text-2xl font-normal text-[#8A5300] group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-2xl pb-5 leading-relaxed text-[#33405F]">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** The last word on a page: one ask, and one quieter way out. */
export function ClosingAsk({ title, body, action, other }: { title: string; body: string; action: { href: string; label: string }; other?: { href: string; label: string } }) {
  return (
    <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20">
      <div className={cn(WRAP, "grid gap-8 lg:grid-cols-[1.4fr_auto] lg:items-end")}>
        <div>
          <h2 className={H2_LIGHT}>{title}</h2>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">{body}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <GoldLink href={action.href}>{action.label}</GoldLink>
          {other && (
            <Link href={other.href} className={cn(TEXT_LINK_LIGHT, "inline-flex min-h-11 items-center")}>
              {other.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
