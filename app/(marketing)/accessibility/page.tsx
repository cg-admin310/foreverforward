import { Metadata } from "next";
import Link from "next/link";
import { CONTACT_INFO } from "@/lib/constants";
import { pageMetadata } from "@/lib/seo/pages";

// Accessibility statement. Only claim what is true today: we aim for WCAG 2.2
// AA and review against it; we don't claim full conformance or an outside
// audit. Update "Known gaps" as they're fixed.

export const metadata: Metadata = pageMetadata("/accessibility");

const h2 = "text-2xl font-bold text-[#0F1E45] mt-12 mb-6";
const p = "text-[var(--ff-muted)] leading-relaxed";
const list = "list-disc pl-6 text-[var(--ff-muted)] space-y-2";
const link = "text-[var(--ff-accent)] underline hover:text-[#0F1E45]";

export default function AccessibilityPage() {
  return (
    <>
      <section className="relative py-16 lg:py-24 bg-[#0F1E45] ff-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">Accessibility</h1>
          <p className="text-white/70">Last updated: December 2, 2026</p>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F2A93B]" />
      </section>

      <section className="py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white ff-light rounded-xl p-8 lg:p-12 border border-[#CBD2E3] shadow-sm">
            <h2 className="text-2xl font-bold text-[#0F1E45] mt-0 mb-6">Our goal</h2>
            <p className={p}>
              Forever Forward wants everyone in our community to be able to use our website, our free courses and the
              Learning Network, including people who use a screen reader, a keyboard instead of a mouse, magnification, or
              captions. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.
            </p>

            <h2 className={h2}>What we do</h2>
            <ul className={list}>
              <li>Our pages are built to work with a keyboard, with a visible focus outline and a &ldquo;Skip to main content&rdquo; link on pages with menus.</li>
              <li>Text and buttons meet WCAG color-contrast levels, including the colors partner organizations choose for their pages on the Learning Network.</li>
              <li>Forms have labels, and errors say what went wrong and how to fix it.</li>
              <li>Images have text descriptions, or are marked as decoration when they add nothing to read.</li>
              <li>Animations slow down or stop when your device is set to reduce motion.</li>
              <li>
                The hands-on 3D labs in our courses also have a diagram view that works with a keyboard and a screen reader,
                and lessons can be read in plain language, as a story, as diagrams, or step by step.
              </li>
              <li>Courses can be printed: facilitators have printable guides and worksheets.</li>
              <li>We review our pages against WCAG 2.2 AA when we build or change them.</li>
            </ul>

            <h2 className={h2}>Known gaps</h2>
            <p className={p}>We&apos;re still working on these:</p>
            <ul className={list}>
              <li>Some timed challenges inside course labs are optional, but don&apos;t yet offer a &ldquo;more time&rdquo; setting.</li>
              <li>A few pop-up panels in the course player don&apos;t yet keep keyboard focus inside them while open.</li>
              <li>Pictures that partner organizations add to their own lessons may not have text descriptions yet.</li>
              <li>
                Downloadable PDFs aren&apos;t yet tagged for screen readers. The same content is on the web page, which is.
              </li>
              <li>
                Marigold and CommonGround are separate apps with their own accessibility work; contact us if you have trouble
                with them.
              </li>
            </ul>

            <h2 className={h2}>Ask for help or another format</h2>
            <p className={p}>
              If something on our site doesn&apos;t work for you, or you need a lesson, form or event information in another
              format, tell us and we&apos;ll help you get what you need. Let us know the page and what happened.
            </p>
            <p className={p}>Need something in Spanish or another language? Ask us and we&apos;ll help.</p>
            <div className="bg-[#ECEFF7] ff-light rounded-lg p-6 mt-4">
              <p className="text-[var(--ff-muted)]">
                Email:{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className={link}>
                  {CONTACT_INFO.email}
                </a>
              </p>
              <p className="text-[var(--ff-muted)] mt-2">
                Phone:{" "}
                <a href={`tel:+1${CONTACT_INFO.phone.replace(/\D/g, "")}`} className={link}>
                  {CONTACT_INFO.phone}
                </a>
              </p>
              <p className="text-[var(--ff-muted)] mt-2">Mail: {CONTACT_INFO.address}</p>
            </div>
            <p className={`${p} mt-4`}>
              For in-person programs and events, tell us what you need when you sign up, or{" "}
              <Link href="/contact" className={link}>
                contact us
              </Link>{" "}
              ahead of time, and we&apos;ll work with you on it.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
