import { Metadata } from "next";
import Link from "next/link";
import { CONTACT_INFO } from "@/lib/constants";

// DRAFT for counsel review. Plain-language update covering the Learning
// Network, Marigold, AI use and the Travis prototype. Have a lawyer check it
// (COPPA, CCPA, consent for minors, AI disclosures) before relying on it. Do
// not add retention periods, encryption claims for Marigold or AI provider
// names until they're confirmed.

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "Forever Forward Foundation's privacy policy. Learn how we collect, use, and protect your personal information.",
  alternates: {
    canonical: "/privacy",
  },
};

const h2 = "text-2xl font-bold text-[#0F1E45] mt-12 mb-6";
const h3 = "text-xl font-semibold text-[#0F1E45] mt-8 mb-4";
const p = "text-[var(--ff-muted)] leading-relaxed";
const list = "list-disc pl-6 text-[var(--ff-muted)] space-y-2";
const link = "text-[var(--ff-accent)] underline hover:text-[#0F1E45]";

export default function PrivacyPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative py-16 lg:py-24 bg-[#0F1E45] ff-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-white/70">Last updated: December 1, 2026</p>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F2A93B]" />
      </section>

      {/* Content */}
      <section className="py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            <div className="bg-white ff-light rounded-xl p-8 lg:p-12 border border-[#CBD2E3] shadow-sm">
              <h2 className="text-2xl font-bold text-[#0F1E45] mt-0 mb-6">
                Introduction
              </h2>
              <p className={p}>
                Forever Forward Foundation (&ldquo;we,&rdquo; &ldquo;our,&rdquo;
                or &ldquo;us&rdquo;) is committed to protecting your privacy.
                This Privacy Policy explains how we collect, use, disclose, and
                safeguard your information when you visit our website, use our
                services, join the Learning Network, or participate in our
                programs.
              </p>
              <p className={p}>
                As a 501(c)(3) nonprofit organization, we handle your
                information with care and transparency. Please read this policy
                carefully. If you do not agree with the terms of this privacy
                policy, please do not access the site or use our services.
              </p>

              <h2 className={h2}>Information We Collect</h2>

              <h3 className={h3}>Information You Provide</h3>
              <p className={p}>
                We collect information you voluntarily provide when you:
              </p>
              <ul className={list}>
                <li>Register for our programs (Career Forward, Future Tech, etc.)</li>
                <li>Join the Learning Network or take one of our free courses</li>
                <li>Take our program-fit assessment</li>
                <li>Make a donation</li>
                <li>
                  Sign up for our newsletter or ask us to tell you when a
                  program or tool is ready
                </li>
                <li>Contact us through our contact form</li>
                <li>Register for events like Movies on the Menu</li>
                <li>Apply to volunteer or partner with us</li>
              </ul>
              <p className={`${p} mt-4`}>
                This information may include your name, email address, phone
                number, mailing address, and any other information you choose
                to provide. Payment details for donations and event tickets are
                handled by our payment processor (see Donations below).
              </p>

              <h3 className={h3}>Automatically Collected Information</h3>
              <p className={p}>
                When you visit our website, we may automatically collect certain
                information including:
              </p>
              <ul className={list}>
                <li>Device and browser information</li>
                <li>IP address and location data</li>
                <li>Pages visited and time spent on our site</li>
                <li>Referring website or source</li>
              </ul>

              <h2 className={h2}>The Learning Network</h2>
              <p className={p}>
                The{" "}
                <Link href="/network" className={link}>
                  Learning Network
                </Link>{" "}
                is where our free courses live, on their own or through a
                partner organization. When you join and take part, we collect:
              </p>
              <ul className={list}>
                <li>
                  <strong>Account details:</strong> your name, email address,
                  and date of birth (to check your age). If you are under 18,
                  we also collect your parent or guardian&apos;s name and email
                  address so they can approve your account.
                </li>
                <li>
                  <strong>Course progress:</strong> the lessons and courses you
                  start and finish.
                </li>
                <li>
                  <strong>Quiz and test answers.</strong>
                </li>
                <li>
                  <strong>Journal entries:</strong> these are private to you.
                  Not even our staff can read them.
                </li>
                <li>
                  <strong>Wall posts and comments:</strong> what you post on
                  the member wall. Other members see only your first name and
                  last initial. The wall is moderated and anyone can report a
                  post.
                </li>
                <li>
                  <strong>Demographic answers (adults only, optional):</strong>{" "}
                  some organizations turn on a few demographic questions for
                  adult members. Every question is optional and has a
                  &ldquo;prefer not to say&rdquo; choice. We never ask teens
                  these questions. Reports show only totals, and any group
                  smaller than five is hidden.
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                <strong>What partner organizations can see:</strong> if you
                joined through a partner organization, that organization can
                see its own members&apos; course progress and aggregate
                reports. Partner organizations can never see your journal.
                Outcome reports we share with funders are aggregate.
              </p>

              <h2 className={h2}>How We Use Your Information</h2>
              <p className={p}>We use the information we collect to:</p>
              <ul className={list}>
                <li>Process program applications and enrollments</li>
                <li>Run the Learning Network and keep track of your course progress</li>
                <li>Coordinate events, workshops, and partnerships</li>
                <li>Process donations and send tax receipts</li>
                <li>Send newsletters and program updates</li>
                <li>Respond to your inquiries and provide support</li>
                <li>Improve our website and services</li>
                <li>Comply with legal obligations</li>
                <li>
                  Send relevant communications about events, programs, and
                  opportunities
                </li>
              </ul>

              <h2 className={h2}>Information Sharing</h2>
              <p className={p}>
                We do not sell, trade, or rent your personal information to
                third parties. We may share your information only in the
                following circumstances:
              </p>
              <ul className={list}>
                <li>
                  <strong>Service Providers:</strong> We work with trusted
                  partners who help us operate our programs and services
                  (payment processors, email services, AI services, etc.).
                  These partners are contractually bound to protect your
                  information.
                </li>
                <li>
                  <strong>Partner Organizations:</strong> If you join the
                  Learning Network through a partner organization, it can see
                  what is described in the Learning Network section above.
                </li>
                <li>
                  <strong>Legal Requirements:</strong> We may disclose
                  information if required by law or in response to valid legal
                  processes.
                </li>
                <li>
                  <strong>With Your Consent:</strong> We may share information
                  with your explicit consent.
                </li>
                <li>
                  <strong>Aggregate Data:</strong> We may share anonymized,
                  aggregate data for reporting and research purposes, including
                  outcome reports for funders.
                </li>
              </ul>

              <h2 className={h2}>How We Use AI</h2>
              <p className={p}>We use AI in these places:</p>
              <ul className={list}>
                <li>
                  <strong>The Learning Network&apos;s lesson engine</strong>{" "}
                  rewords lessons so they fit different learners.
                </li>
                <li>
                  <strong>Marigold</strong> reads an IEP that a parent uploads
                  and explains it (see below).
                </li>
                <li>
                  <strong>Stories from My Future:</strong> kids write a story
                  with an AI writing partner, with a mentor.
                </li>
                <li>
                  <strong>Our contact form:</strong> incoming messages are
                  sorted so they reach the right person.
                </li>
                <li>
                  <strong>Travis</strong>, our AI resource manager prototype
                  (see below).
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                We send personal information to AI providers only to provide
                the feature you are using. We don&apos;t use your information
                to train our own AI models.
              </p>

              <h2 className={h2}>Marigold</h2>
              <p className={p}>
                Marigold is a separate app at{" "}
                <a href="https://marigold.4everforward.net" className={link}>
                  marigold.4everforward.net
                </a>
                . When a parent uploads a child&apos;s IEP, the document is
                processed to produce a plain-language explanation. Marigold
                explains; it doesn&apos;t give advice. Please read
                Marigold&apos;s own privacy notice before you upload, and{" "}
                <Link href="/contact" className={link}>
                  contact us
                </Link>{" "}
                first if you have any questions.
              </p>

              <h2 className={h2}>Travis AI</h2>
              <p className={p}>
                Travis, our AI resource manager, is in development and is not
                available to the public. Today it is a text chat prototype our
                team uses with people in our programs. When someone in our
                programs uses the prototype:
              </p>
              <ul className={list}>
                <li>Conversations are used to provide support and point them to resources</li>
                <li>
                  Information may be shared with case workers to ensure they
                  receive the best support
                </li>
              </ul>

              <h2 className={h2}>Donations and Email Lists</h2>
              <p className={p}>
                Donations are processed by Stripe. We don&apos;t store card
                numbers on our site or systems. We keep a record of each gift
                and the fund the donor chose so we can send receipts and track
                giving.
              </p>
              <p className={p}>
                If you sign up for our newsletter or ask us to tell you when a
                program or tool is ready, we use your email address for that.
                You can unsubscribe at any time.
              </p>

              <h2 className={h2}>Data Security</h2>
              <p className={p}>
                We implement appropriate technical and organizational measures
                to protect your personal information, including:
              </p>
              <ul className={list}>
                <li>Encrypted (HTTPS) connections to our website</li>
                <li>Secure server infrastructure</li>
                <li>Limited access to personal information by authorized personnel only</li>
              </ul>
              <p className={`${p} mt-4`}>
                However, no method of transmission over the Internet is 100%
                secure. While we strive to protect your information, we cannot
                guarantee absolute security.
              </p>

              <h2 className={h2}>Your Rights and Choices</h2>
              <p className={p}>You have the right to:</p>
              <ul className={list}>
                <li>
                  <strong>Access:</strong> Request a copy of the personal
                  information we hold about you
                </li>
                <li>
                  <strong>Correction:</strong> Request that we correct
                  inaccurate information
                </li>
                <li>
                  <strong>Deletion:</strong> Request that we delete your
                  personal information (subject to legal requirements)
                </li>
                <li>
                  <strong>Opt-Out:</strong> Unsubscribe from marketing
                  communications at any time
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                To exercise these rights, please reach us through our{" "}
                <Link href="/contact" className={link}>
                  contact page
                </Link>
                .
              </p>

              <h2 className={h2}>Cookies and Tracking</h2>
              <p className={p}>
                We use cookies only to keep you signed in and to make the site
                work, for example in the Learning Network. We count page visits
                with Vercel Web Analytics, which doesn&apos;t use cookies,
                doesn&apos;t follow you to other sites, and only gives us totals,
                like how many people visited a page. We don&apos;t use advertising
                trackers. You can control cookies in your browser settings;
                turning them off will sign you out of the Learning Network.
              </p>

              <h2 className={h2}>Children&apos;s and Teens&apos; Privacy</h2>
              <p className={p}>
                Some of our programs serve minors. Learning Network members
                must be 13 or older. Members under 18 need a parent or guardian
                to give consent by email before they can take part. We
                don&apos;t knowingly collect personal information online from
                children under 13.
              </p>
              <p className={p}>
                Children ages 6 to 12 take part in Stories from My Future in
                person, through our events and with a parent&apos;s
                involvement. They don&apos;t create accounts.
              </p>
              <p className={p}>
                We take additional precautions to protect children&apos;s
                information and comply with applicable laws including COPPA. If
                you believe a child under 13 has given us personal information
                online, please{" "}
                <Link href="/contact" className={link}>
                  contact us
                </Link>
                .
              </p>

              <h2 className={h2}>California Privacy Rights</h2>
              <p className={p}>
                California residents have additional rights under the California
                Consumer Privacy Act (CCPA), including the right to know what
                personal information is collected, the right to delete personal
                information, and the right to opt-out of the sale of personal
                information. As noted above, we do not sell personal
                information.
              </p>

              <h2 className={h2}>Changes to This Policy</h2>
              <p className={p}>
                We may update this Privacy Policy from time to time. We will
                notify you of any changes by posting the new Privacy Policy on
                this page and updating the &ldquo;Last updated&rdquo; date. We
                encourage you to review this Privacy Policy periodically.
              </p>

              <h2 className={h2}>Contact Us</h2>
              <p className={p}>
                If you have questions or concerns about this Privacy Policy,
                please reach us through our{" "}
                <Link href="/contact" className={link}>
                  contact page
                </Link>
                , or write or call:
              </p>
              <div className="bg-[#ECEFF7] ff-light rounded-lg p-6 mt-4">
                <p className="text-[#0F1E45] font-semibold">
                  Forever Forward Foundation
                </p>
                <p className="text-[var(--ff-muted)] mt-2">{CONTACT_INFO.address}</p>
                <p className="text-[var(--ff-muted)] mt-2">
                  Phone:{" "}
                  <a
                    href={`tel:+1${CONTACT_INFO.phone.replace(/\D/g, "")}`}
                    className={link}
                  >
                    {CONTACT_INFO.phone}
                  </a>
                </p>
              </div>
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
