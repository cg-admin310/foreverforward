import Link from "next/link";
import { ArrowRight, Server } from "lucide-react";

/**
 * A short pointer to headset practice, shown under the "Try it" lab on the
 * IT pages: the browser lab at home, the headset version in class.
 */
export function HeadsetPracticeNote() {
  return (
    <section aria-label="Headset practice" className="bg-[#ECEFF7] ff-light pb-16 sm:pb-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 rounded-2xl border border-[#33447A] bg-[#0F1E45] ff-dark p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F2A93B]/40 bg-[#F2A93B]/10">
              <Server className="h-5 w-5 text-[#FFC85C]" aria-hidden />
            </span>
            <p className="text-[#F5F7FC]">
              <span className="font-semibold text-[#FFC85C]">In class: headset practice.</span>{" "}
              <span className="text-[#B8C2DC]">
                Rack and cable servers, swap parts and fix problems in a virtual data center on Meta Quest 3 headsets.
              </span>
            </p>
          </div>
          <Link
            href="/headset-practice"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
          >
            How it works <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
