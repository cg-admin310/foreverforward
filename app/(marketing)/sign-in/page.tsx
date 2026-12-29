// One place to sign in. Each area keeps its own sign-in page; this one sends
// people to the right one.

import type { Metadata } from "next";
import Link from "next/link";
import { DoorsHero, LinkRows } from "@/components/site/doors";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to Lula or the Learning Network.", robots: { index: false } };

const DOORS = [
  { href: "/lula/sign-in", name: "Lula", line: "Kids, teens, parents, guardians, tutors and Lula educators." },
  { href: "/network/forever-forward/sign-in", name: "Learning Network", line: "Adults in a Forever Forward class, and instructors." },
];

export default function SignInPage() {
  return (
    <>
      <DoorsHero title="Welcome back." gold="Where to?" body="Pick the one you use." />
      <section className="bg-[#F5F7FC] py-12 ff-light sm:py-16">
        <div className="mx-auto max-w-3xl px-5 sm:px-6">
          <LinkRows links={DOORS} />
          <dl className="mt-10 space-y-6 text-[#4A5677]">
            <div>
              <dt className="font-bold text-[#0F1E45]">Working with a case manager?</dt>
              <dd className="mt-1">
                Open the private link in your email. Can&apos;t find it?{" "}
                <Link href="/get-started?for=me" className="font-semibold text-[#0F1E45] underline underline-offset-4">Get a new one</Link>.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-[#0F1E45]">In a class at another organization?</dt>
              <dd className="mt-1">Use the web address your organization gave you. It has its own sign-in.</dd>
            </div>
          </dl>
          <p className="mt-10 border-t border-[#CBD2E3] pt-5 text-sm text-[#4A5677]">
            Forever Forward staff: <Link href="/login" className="underline underline-offset-4">sign in here</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
