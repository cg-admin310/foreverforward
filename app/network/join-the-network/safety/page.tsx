import type { Metadata } from "next";
import Link from "next/link";
import { NetworkFooter } from "@/components/network/public-chrome";
import { SAFETY_SHEET } from "@/lib/network/safety-sheet";

export const metadata: Metadata = {
  title: { absolute: "Safety and data, on one page | Forever Forward Learning Network" },
  description:
    "Background checks, parent consent, private journals, data retention and headset safety for organizations running Learning Network courses.",
};

/** One page an organization can hand to its board, school or insurer. Prints on one sheet. */
export default function SafetySheetPage() {
  return (
    <div className="min-h-screen bg-[#F0F3FA] ff-light print:bg-white">
      <header className="bg-[#0F1E45] ff-dark text-white print:bg-white print:text-[#0F1E45]">
        <div className="mx-auto max-w-4xl px-4 pb-10 pt-6 sm:px-6 print:pb-2 print:pt-0">
          <Link
            href="/network/join-the-network"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-white/80 underline-offset-4 hover:underline print:hidden"
          >
            Back to joining the Learning Network
          </Link>
          <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl print:mt-0 print:text-2xl">
            Safety and data, on one page
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/75 print:mt-1 print:text-sm print:text-[#26345F]">
            For organizations running a Learning Network course, and for the board, school or insurer they answer to.
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 print:py-3">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 print:grid-cols-2 print:gap-y-3">
          {SAFETY_SHEET.map((s) => (
            <section key={s.title} className="break-inside-avoid">
              <h2 className="text-xl font-bold text-[#0F1E45] print:text-sm">{s.title}</h2>
              <ul className="mt-3 space-y-2 print:mt-1 print:space-y-0.5">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-2.5 text-[15px] leading-relaxed text-[#26345F] print:text-[10px] print:leading-snug">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F1E45] print:mt-1.5" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-10 text-sm text-[var(--ff-muted)] print:hidden">
          Read the full terms in the{" "}
          <Link href="/network/join-the-network/sample-agreement" className="font-semibold text-[#0F1E45] underline underline-offset-4">
            sample partner agreement
          </Link>
          , or{" "}
          <Link href="/network/join-the-network#ask-to-join" className="font-semibold text-[#0F1E45] underline underline-offset-4">
            ask when you apply
          </Link>
          .
        </p>
      </main>
      <div className="print:hidden">
        <NetworkFooter />
      </div>
    </div>
  );
}
