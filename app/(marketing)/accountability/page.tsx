import { Metadata } from "next";
import Link from "next/link";
import { CONTACT_INFO } from "@/lib/constants";
import { pageMetadata } from "@/lib/seo/pages";

// DRAFT for counsel review. A plain-language first pass at who is accountable
// for Forever Forward and how it keeps people safe and treats them fairly.
// Have a lawyer check the nondiscrimination, youth safety and privacy wording
// before relying on it. Only state facts that are true today: no board, no
// financial figures, no ratio claims until confirmed. The Live Scan and
// mandated-reporter policy was confirmed by TJ on 2026-12-03.

export const metadata: Metadata = pageMetadata("/accountability");

const h2 = "text-2xl font-bold text-[#0F1E45] mt-12 mb-6 scroll-mt-24";
const p = "text-[var(--ff-muted)] leading-relaxed";
const list = "list-disc pl-6 text-[var(--ff-muted)] space-y-2";
const link = "text-[var(--ff-accent)] underline hover:text-[#0F1E45]";

export default function AccountabilityPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative py-16 lg:py-24 bg-[#0F1E45] ff-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            Accountability, safety and privacy
          </h1>
          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-white/80">
            Who runs Forever Forward, how we handle money, how we keep young people safe, and how we use AI. In plain
            words, so you can check us.
          </p>
          <p className="mt-4 text-white/70">Last updated: December 1, 2026</p>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F2A93B]" />
      </section>

      {/* Content */}
      <section className="py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            <div className="bg-white ff-light rounded-xl p-8 lg:p-12 border border-[#CBD2E3] shadow-sm">
              <h2
                id="who-we-are"
                className="text-2xl font-bold text-[#0F1E45] mt-0 mb-6 scroll-mt-24"
              >
                Who we are
              </h2>
              <p className={p}>
                Forever Forward Foundation is a Los Angeles nonprofit, founded
                in 2023. We&apos;re a 501(c)(3) public charity.
              </p>
              <ul className={list}>
                <li>Legal name: Forever Forward Foundation</li>
                <li>Status: 501(c)(3) public charity</li>
                <li>EIN: {CONTACT_INFO.ein}</li>
                <li>Founded: 2023</li>
                <li>Address: {CONTACT_INFO.address}</li>
              </ul>
              <p className={p}>
                <a
                  href="https://apps.irs.gov/app/eos/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={link}
                >
                  Verify our status with the IRS: search EIN {CONTACT_INFO.ein}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>

              <h2 id="leadership" className={h2}>
                Leadership
              </h2>
              <p className={p}>
                Thomas &ldquo;TJ&rdquo; Wilform, a father born in Compton who built
                and ran data center and IT systems for a living, founded Forever
                Forward and leads it as founder and CEO.
              </p>

              <h2 id="how-we-use-money" className={h2}>
                How we use money
              </h2>
              <ul className={list}>
                <li>
                  Every gift is tracked by the fund the donor chooses.
                </li>
                <li>
                  Donations are tax-deductible to the extent the law allows.
                </li>
              </ul>
              <p className={p}>
                We&apos;ll publish an annual report here. Our IRS filings are
                available on request, as they are for every 501(c)(3).{" "}
                <Link href="/contact" className={link}>
                  Ask us for them
                </Link>
                .
              </p>

              <h2 id="nondiscrimination" className={h2}>
                Fair to everyone
              </h2>
              <p className={p}>
                Forever Forward does not discriminate on the basis of race,
                color, national origin, religion, sex, gender identity or
                expression, sexual orientation, age, disability, marital or
                parental status, veteran status, or any other characteristic
                protected by law. This applies to our programs and services,
                to hiring and employment, and to volunteering.
              </p>
              <p className={p}>
                We focus our outreach on neighborhoods that technology has
                overlooked, and every program is open to anyone who meets its
                age and program rules.
              </p>
              <p className={p}>
                People with a record are welcome in all of our adult programs,
                and we don&apos;t ask about it. Some steps outside our classes
                can have their own rules: a data center may check ID for a
                visit, and some employers run background checks.
              </p>

              <h2 id="youth-safety" className={h2}>
                Keeping young people safe
              </h2>
              <p className={p}>
                In our online Learning Network:
              </p>
              <ul className={list}>
                <li>Members must be 13 or older.</li>
                <li>
                  Anyone under 18 needs a parent or guardian to approve by
                  email before they can take part.
                </li>
                <li>
                  Other members see only a first name and last initial.
                </li>
                <li>
                  Journal answers are private: other members and your
                  organization&apos;s leaders can&apos;t see them, and our staff
                  reach the database only to keep the service working.
                </li>
                <li>
                  The member wall is moderated, and anyone can report anything
                  they see there.
                </li>
                <li>Teens are never asked for demographic information.</li>
              </ul>
              <p className={p}>
                In person:
              </p>
              <ul className={list}>
                <li>
                  Everyone who works with young people under 18 completes a
                  Live Scan background check and mandated-reporter training
                  before their first session. That includes our staff,
                  instructors and volunteers.
                </li>
                <li>
                  In-person youth programs are always supervised by Forever
                  Forward staff or trained partners.
                </li>
              </ul>

              <h2 id="your-information-and-ai" className={h2}>
                Your information and AI
              </h2>
              <p className={p}>
                We collect what we need to run our programs: things like your
                name and email when you sign up, contact or give, and your
                course progress if you join the Learning Network. Demographic
                questions are only asked of adults, only when an organization
                turns them on, and every one is optional with a &ldquo;prefer
                not to say&rdquo; choice. Reports show only totals, and any
                group smaller than five is hidden. Outcome reports we share
                with funders are aggregate.
              </p>
              <p className={p}>We use AI in a few places:</p>
              <ul className={list}>
                <li>
                  The Learning Network&apos;s lesson engine rewords lessons so
                  they fit different learners.
                </li>
                <li>
                  Marigold reads a child&apos;s IEP that a parent uploads and
                  explains it in plain language. It explains; it doesn&apos;t
                  advise.
                </li>
                <li>
                  In Stories from My Future, kids write a story with an AI
                  writing partner, always with a mentor.
                </li>
                <li>
                  Messages sent through our contact form are sorted so they
                  reach the right person.
                </li>
                <li>
                  The program finder on the Programs page reads what you type
                  to suggest programs from our list. It isn&apos;t saved.
                </li>
                <li>
                  Travis helps our case managers look up cases and draft emails,
                  calls and notes. A person approves each one before it goes
                  anywhere. Adults in our programs can ask it questions too. On
                  our public pages it answers questions about Forever Forward,
                  and that chat isn&apos;t saved. Sprig does the same for parents in LULA. A phone line is still in
                  development.
                </li>
                <li>
                  Most pictures on this site are illustrations made with AI:
                  the painted neighborhood on the home page and the photos
                  of rooms, tools and people at work. They show what our
                  programs look like, not real participants or results. We
                  swap in real photos from our events as we take them.
                </li>
              </ul>
              <p className={p}>
                AI output in our tools is reviewed or explained, as with
                Marigold and Stories from My Future above. We don&apos;t sell personal information. Read
                our full{" "}
                <Link href="/privacy" className={link}>
                  privacy policy
                </Link>{" "}
                for the details, and{" "}
                <Link href="/how-we-built-this" className={link}>
                  how we built this site
                </Link>{" "}
                for the tools behind it.
              </p>

              <h2 id="accessibility" className={h2}>
                Accessibility
              </h2>
              <p className={p}>
                Our goal is for this site and our courses to meet the Web
                Content Accessibility Guidelines (WCAG) 2.2 at level AA. So far
                we&apos;ve:
              </p>
              <ul className={list}>
                <li>Made our menus work with a keyboard</li>
                <li>Added a skip link to jump straight to the main content</li>
                <li>Kept a visible focus outline on links and buttons</li>
                <li>Respected your device&apos;s reduced-motion setting</li>
                <li>
                  Given every 3D lab in our courses a Diagram view
                </li>
              </ul>
              <p className={p}>
                If something doesn&apos;t work for you, or you need an
                accommodation for an event or class, please{" "}
                <Link href="/contact" className={link}>
                  let us know
                </Link>
                . We&apos;ll reply within five business days.
              </p>

              <h2 id="contact" className={h2}>
                Contact
              </h2>
              <p className={p}>
                Questions about anything on this page? Reach us through our{" "}
                <Link href="/contact" className={link}>
                  contact page
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/"
              className="text-[var(--ff-accent)] hover:underline font-medium"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
