import type { Metadata } from "next";
import Link from "next/link";
import { GetStartedForm } from "./form";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-started");

const ELSEWHERE = [
  { who: "I'm signing up my child or teen", href: "/get-involved/enroll" },
  { who: "I'm a teen", href: "/network/courses/tech-ready-youth" },
  { who: "I'm here for a family event", href: "/events" },
  { who: "I'm with an organization", href: "/get-involved/partner" },
  { who: "I want to give or volunteer", href: "/get-involved/donate" },
] as const;

export default function GetStartedPage() {
  return (
    <>
      <section className="bg-[#0F1E45] pb-28 pt-28 ff-dark sm:pt-36">
        <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.02] tracking-tight text-[#F5F7FC] sm:text-6xl">
            Let&apos;s figure out <span className="text-[#F2A93B]">what&apos;s next.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
            Tell us who you are. We&apos;ll email you a private page where you can pick a time to talk and start your plan. No account needed.
          </p>
        </div>
      </section>
      <section className="bg-[#F5F7FC] pb-20 ff-light">
        <div className="mx-auto grid max-w-5xl gap-10 px-5 sm:px-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-8">
          <div className="-mt-16 rounded-2xl border border-[#CBD2E3] bg-white p-6 sm:p-8">
            <GetStartedForm />
          </div>
          <nav aria-labelledby="elsewhere" className="lg:pt-10">
            <h2 id="elsewhere" className="text-lg font-bold text-[#0F1E45]">Here for something else?</h2>
            <ul className="mt-3 divide-y divide-[#CBD2E3] border-y border-[#CBD2E3]">
              {ELSEWHERE.map((e) => (
                <li key={e.href}>
                  <Link href={e.href} className="flex min-h-12 items-center font-medium text-[#0F1E45] underline-offset-4 hover:underline">{e.who}</Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[#4A5677]">
              Rather call? <a href="tel:+13239707083" className="font-semibold text-[#0F1E45] underline underline-offset-4">(323) 970-7083</a>
            </p>
          </nav>
        </div>
      </section>
    </>
  );
}
