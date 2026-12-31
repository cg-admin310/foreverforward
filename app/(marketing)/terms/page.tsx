import { Metadata } from "next";
import Link from "next/link";
import { CONTACT_INFO } from "@/lib/constants";

// DRAFT for counsel review. This is a plain-language first pass written for
// the site launch, not reviewed legal text. Have a lawyer check it (age rules,
// donations and refunds, liability) before relying on it.

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The plain-language terms for using the Forever Forward website, free courses and Learning Network.",
  alternates: {
    canonical: "/terms",
  },
};

const h2 = "text-2xl font-bold text-[#0F1E45] mt-12 mb-6";
const p = "text-[var(--ff-muted)] leading-relaxed";
const list = "list-disc pl-6 text-[var(--ff-muted)] space-y-2";
const link = "text-[var(--ff-accent)] underline hover:text-[#0F1E45]";

export default function TermsPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative py-16 lg:py-24 bg-[#0F1E45] ff-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            Terms of use
          </h1>
          <p className="text-white/70">Last updated: December 2, 2026</p>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F2A93B]" />
      </section>

      {/* Content */}
      <section className="py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            <div className="bg-white ff-light rounded-xl p-8 lg:p-12 border border-[#CBD2E3] shadow-sm">
              <h2 className="text-2xl font-bold text-[#0F1E45] mt-0 mb-6">
                Who runs this site
              </h2>
              <p className={p}>
                This website, our free courses and the Learning Network are run
                by Forever Forward Foundation (&ldquo;Forever Forward,&rdquo;
                &ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;), a
                California nonprofit and 501(c)(3) organization, EIN{" "}
                {CONTACT_INFO.ein}.
              </p>
              <p className={p}>
                By using the site or our courses, you agree to these terms. If
                you don&apos;t agree, please don&apos;t use them. Our{" "}
                <Link href="/privacy" className={link}>
                  privacy policy
                </Link>{" "}
                explains what information we collect and how we use it.
              </p>

              <h2 className={h2}>Using the site and our courses</h2>
              <p className={p}>
                Our courses and materials are here to help you learn. You may
                use them for your own learning, and organizations in the
                Learning Network may use them with their members. Please
                don&apos;t:
              </p>
              <ul className={list}>
                <li>Break the law or help anyone else break it while using the site</li>
                <li>Harass, threaten or harm other learners, facilitators or staff</li>
                <li>Try to get into accounts, data or parts of the site that aren&apos;t yours</li>
                <li>Upload viruses or anything meant to damage the site or other people&apos;s devices</li>
                <li>Copy large parts of the site or courses to sell or pass off as your own</li>
              </ul>
              <p className={p}>
                We can limit or end access for anyone who breaks these terms.
              </p>

              <h2 className={h2}>Accounts and age rules</h2>
              <ul className={list}>
                <li>
                  You must be 13 or older to create an account. For a younger
                  kid on LULA, their parent or guardian creates it.
                </li>
                <li>
                  If you are under 18, you need a parent or guardian&apos;s
                  consent to join the Learning Network. Your parent or guardian
                  agrees to these terms and our privacy policy for you when
                  they say yes.
                </li>
                <li>
                  On LULA, only a parent or legal guardian who is 18 or older
                  can set up an account for a kid. You&apos;re responsible for
                  what you switch on for them, and you can delete their
                  account any time.
                </li>
                <li>
                  An organization&apos;s admin can add adults (18 and older)
                  directly. Teens always join through the organization&apos;s
                  join page so a parent or guardian is asked.
                </li>
                <li>
                  Give us accurate information, keep your password to yourself,
                  and tell us if you think someone else is using your account.
                  You are responsible for what happens under your account.
                </li>
                <li>
                  You can ask us to close your account at any time. We, or the
                  organization you joined, can also turn off an account that
                  breaks these terms.
                </li>
              </ul>

              <h2 className={h2}>Organizations on the Learning Network</h2>
              <p className={p}>
                Partner organizations run their own spaces on the
                Learning Network. Their admins and instructors can see and
                manage their own members, as described in our privacy policy.
                An organization that builds its own courses is responsible for
                them, and agrees to follow these terms and the partner
                agreement it signs with us.
              </p>

              <h2 className={h2}>What you post</h2>
              <p className={p}>
                Some parts of the Learning Network let you post, such as
                member walls, comments and class work. You keep ownership of
                what you post. You give us, and the organization you joined,
                permission to show it within the site so the course and your
                organization&apos;s members can see it. You can delete your own
                posts and replies at any time.
              </p>
              <p className={p}>
                Posts are moderated. Anyone can report a post that seems
                harmful, hateful, unsafe or off-topic, and we or the hosting
                organization may remove it. Please don&apos;t post other
                people&apos;s private information, or anything you don&apos;t
                have the right to share.
              </p>

              <h2 className={h2}>AI in our lessons and tools</h2>
              <p className={p}>
                Some lessons can be reworded by AI to match how you like to
                learn, and some of our tools use AI. Reworded lessons are meant
                to teach the same points as the original, which our team
                wrote, but AI can make mistakes. If something looks wrong,
                check the original lesson or ask your facilitator, and please
                tell us.
              </p>

              <h2 className={h2}>Jobs, pay and career information</h2>
              <p className={p}>
                Pay figures, job outlooks and career paths in our courses come
                from the public sources we name next to them. They are
                estimates to help you plan, not promises of a job or a wage.
              </p>

              <h2 className={h2}>Our content</h2>
              <p className={p}>
                The site, our courses, our name and our logos belong to Forever
                Forward or the people who licensed them to us. Using the site
                doesn&apos;t give you ownership of them. Ask us first if you
                want to reuse our materials outside your own learning or your
                organization&apos;s classes.
              </p>
              <p className={p}>
                If you believe something on our site uses your work without
                permission, email{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className={link}>
                  {CONTACT_INFO.email}
                </a>{" "}
                with what it is, where it appears, and how to reach you. We
                will look into it and remove it if it shouldn&apos;t be there.
              </p>

              <h2 className={h2}>Tools and sites we link to</h2>
              <p className={p}>
                We link to tools and sites that other people run, or that run
                as their own apps. Marigold and CommonGround are separate apps
                with their own terms and privacy policies, and those terms apply
                when you use them. We aren&apos;t responsible for the content or
                practices of sites we don&apos;t run.
              </p>

              <h2 className={h2}>Donations</h2>
              <p className={p}>
                Donations to Forever Forward are tax-deductible to the extent
                allowed by law. Keep your receipt for your records. Payments
                are handled by our payment processor, not stored on this site.
              </p>
              <p className={p}>
                If you made a mistake or changed your mind, ask us for a refund
                and we&apos;ll work with you. You can cancel a monthly gift at
                any time.
              </p>

              <h2 className={h2}>No warranties</h2>
              <p className={p}>
                We work hard to keep the site and courses accurate and running,
                but we provide them &ldquo;as is.&rdquo; We can&apos;t promise
                they&apos;ll always be available, error-free or right for your
                situation, and finishing a course doesn&apos;t guarantee a job,
                certification or any other result. Nothing on the site is legal,
                medical, financial or professional advice.
              </p>

              <h2 className={h2}>Limitation of liability</h2>
              <p className={p}>
                To the extent the law allows, Forever Forward and its staff,
                volunteers and partners are not liable for indirect or
                consequential losses that come from using, or not being able to
                use, the site, courses or linked tools. Some places don&apos;t
                allow these limits, so they may not all apply to you.
              </p>

              <h2 className={h2}>Governing law</h2>
              <p className={p}>
                These terms are governed by the laws of the State of
                California. If a part of these terms can&apos;t be enforced,
                the rest still applies.
              </p>

              <h2 className={h2}>Changes to these terms</h2>
              <p className={p}>
                We may update these terms as the site and our programs grow.
                When we do, we&apos;ll post the new version here and change the
                &ldquo;Last updated&rdquo; date. If a change is significant,
                we&apos;ll do our best to let account holders know. Using the
                site after a change means you accept the new terms.
              </p>

              <h2 className={h2}>Contact</h2>
              <p className={p}>
                Questions about these terms? Email{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className={link}>
                  {CONTACT_INFO.email}
                </a>
                , call {CONTACT_INFO.phone}, write to {CONTACT_INFO.address}, or
                use our{" "}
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
