"use client";

/**
 * "Try it": one lab from the courses on a main-site page. Nothing heavy loads
 * until the section is about to scroll into view; it opens in the Diagram view
 * (works on every device) with "Show in 3D" one click away. Below it, a link
 * to the free course the lab comes from.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SampleScene } from "@/components/network/syllabus/sample-scene";
import type { ProgramLab } from "@/lib/data/labs";
import { isTeenClass } from "@/lib/data/learning-network";

export function TryItLab({ lab, headingId = "try-it" }: { lab: ProgramLab; headingId?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      // Very old browsers: load straight away (a callback, not a state update in the effect body).
      queueMicrotask(() => setNear(true));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby={headingId} className="bg-[#ECEFF7] ff-light py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-semibold text-[var(--ff-accent)]">Try it now, free, no sign-up</p>
          <h2 id={headingId} className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl">
            {lab.label}
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-[#4A5677]">{lab.blurb}</p>
        </div>
        <div ref={ref} className="mt-8 min-h-[420px]">
          {near ? (
            <SampleScene scene={lab.scene} label={lab.label} theme={lab.theme} config={{ ...lab.config, challenge: false }} />
          ) : (
            <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-[#CBD2E3] bg-white ff-light text-sm text-[#4A5677]">
              Getting the lab ready…
            </div>
          )}
        </div>
        {lab.course && (
          <p className="mt-6 text-[#0F1E45]">
            This lab is part of {lab.course.name}, {isTeenClass(lab.course.slug) ? "a free LULA class for ages 13 to 18" : "a Learning Network course taught as a class"}, with job simulators like this one.{" "}
            <Link
              href={isTeenClass(lab.course.slug) ? `/lula/courses/${lab.course.slug}` : `/network/courses/${lab.course.slug}`}
              className="inline-flex items-center gap-1 font-semibold underline decoration-[#F2A93B] decoration-2 underline-offset-4"
            >
              See the whole course <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
