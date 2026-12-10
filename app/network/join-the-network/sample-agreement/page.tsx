import type { Metadata } from "next";
import Link from "next/link";
import { Markdown } from "@/components/network/markdown";
import { NetworkFooter } from "@/components/network/public-chrome";
import { SAMPLE_AGREEMENT, SAMPLE_DATA_SHARING } from "@/lib/network/sample-agreement";

export const metadata: Metadata = {
  title: { absolute: "Sample partner agreement | Forever Forward Learning Network" },
  description:
    "Read the Learning Network's sample partner agreement and data-sharing schedule before your organization applies.",
};

/** The terms an organization signs, shown before it applies, so nothing in them is a surprise. */
export default function SampleAgreementPage() {
  return (
    <div className="min-h-screen bg-[#F0F3FA] ff-light">
      <header className="bg-[#0F1E45] ff-dark text-white">
        <div className="mx-auto max-w-3xl px-4 pb-12 pt-6 sm:px-6">
          <Link href="/network/join-the-network" className="text-sm font-semibold text-white/80 underline-offset-4 hover:underline">
            Back to joining the Learning Network
          </Link>
          <h1 className="mt-10 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">Sample partner agreement</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/75">
            This is the agreement and data-sharing schedule we start from. Once you&apos;re approved, we send the version
            for your organization, with your quote, for both sides to sign.
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-12 px-4 py-12 sm:px-6">
        <Markdown text={SAMPLE_AGREEMENT} />
        <Markdown text={SAMPLE_DATA_SHARING} />
        <p className="text-sm text-[var(--ff-muted)]">
          Questions about the terms?{" "}
          <Link href="/network/join-the-network#ask-to-join" className="font-semibold text-[#0F1E45] underline underline-offset-4">
            Ask when you apply
          </Link>{" "}
          and we&apos;ll answer before anything is signed.
        </p>
      </main>
      <NetworkFooter />
    </div>
  );
}
