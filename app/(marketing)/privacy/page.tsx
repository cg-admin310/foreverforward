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
            Privacy policy
          </h1>
          <p className="text-white/70">Last updated: January 1, 2027</p>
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
                <li>Register for our programs and courses (Future Tech, the Learning Network, etc.)</li>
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
                <li>
                  When something breaks, an error report with the page, the
                  kind of device and browser, and what went wrong, so we can
                  fix it
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                <strong>Youth program sign-ups:</strong> when a parent or
                guardian signs a child up for an in-person youth program, we
                collect what they give us, such as the child&apos;s name, date
                of birth, school and grade, and emergency contacts.
              </p>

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
                  <strong>Journal entries:</strong> private to you. Other
                  members and your organization&apos;s leaders can&apos;t see
                  them. A small number of Forever Forward staff who run the
                  database could reach them, and only do so to keep the service
                  working. A journal entry you haven&apos;t sent yet is saved in
                  your browser and cleared when you sign out.
                </li>
                <li>
                  <strong>How you like to learn:</strong> the style you pick
                  and the world you want examples from (for example, sports or
                  nursing). We send these, with the lesson, to an AI service to
                  reword the lesson for you.
                </li>
                <li>
                  <strong>Classes:</strong> if you join a class, which sessions
                  you attended.
                </li>
                <li>
                  <strong>Certificates:</strong> when you finish a course that
                  awards one, your name, the course and the date. Anyone with
                  the certificate&apos;s code can check it on our site, which
                  shows only your first name and last initial.
                </li>
                <li>
                  <strong>Follow-up questions:</strong> after a course, we may
                  ask a few optional questions (for example, about work or
                  school) to see whether the course helped.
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
                  adult members: gender, race and ethnicity, veteran status,
                  work, highest education, zip code, and whether you belong to
                  groups some grants ask about (age 60 or older, living with a
                  disability, learning English, rural, low-income, formerly
                  incarcerated). Every question is optional and has a
                  &ldquo;prefer not to say&rdquo; choice. We never ask teens
                  these questions. Reports show only totals, and any group
                  smaller than five is hidden.
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                <strong>What partner organizations can see:</strong> if you
                joined through a partner organization, its admins and
                instructors can see their own members&apos; names, email
                addresses, course progress, quiz answers, class attendance and
                aggregate reports. For members under 18 they also see the
                parent or guardian&apos;s name and email and whether they
                agreed. Partner organizations can never see your journal.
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
                  (payment processors, email services, AI services, virus
                  scanning, etc.).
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
                  <strong>The program finder:</strong> what you type about
                  yourself is sent to an AI service to suggest programs. Please
                  don&apos;t include private details.
                </li>
                <li>
                  <strong>Our contact, volunteer and partner forms:</strong>{" "}
                  incoming messages, with the name and organization you give,
                  are sorted by an AI service so they reach the right person.
                </li>
                <li>
                  <strong>Travis</strong>, an AI assistant for visitors, our
                  case managers and the adults in our programs (see below).
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                We send personal information to AI providers only to provide
                the feature you are using. We don&apos;t use your information
                to train our own AI models. AI can make mistakes; reworded
                lessons teach the same points as the original, which our team
                wrote.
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

              <h2 className={h2}>Travis</h2>
              <p className={p}>
                Travis is an AI assistant that works in three places, and Sprig
                is its helper in LULA. (A
                phone line is{" "}
                <Link href="/about/travis" className={link}>
                  still in development
                </Link>
                .)
              </p>
              <ul className={list}>
                <li>
                  <strong>On our public pages:</strong> &ldquo;Ask Travis&rdquo;
                  answers questions about Forever Forward. What you type, and
                  which page you&apos;re on, goes to our AI provider, Anthropic, to
                  write the answer. We don&apos;t
                  save the chat, and nobody on our team reads it. It&apos;s gone
                  when you close or reload the page. Please don&apos;t type private
                  details. In an emergency, call 911, or call or text 988.
                </li>
                <li>
                  <strong>In LULA:</strong> &ldquo;Ask Sprig&rdquo; answers
                  parents&rsquo; and guardians&rsquo; questions the same way: what you
                  type, and which page you&apos;re on, goes to Anthropic to write
                  the answer, and we don&apos;t save it. Sprig knows whether
                  you&apos;re signed in with a parent account, and can&apos;t see
                  your kids, their work or their messages. It&apos;s for grown-ups,
                  so a kid&apos;s sign-in can&apos;t use it.
                </li>
                <li>
                  <strong>For our case managers:</strong> Travis reads the cases
                  they already have access to (program, goals, intake answers,
                  course progress, check-in notes and appointments) to answer
                  their questions and draft emails, appointments and notes. A
                  person reviews every draft before anything is sent or saved.
                  We leave out phone numbers and email addresses.
                </li>
                <li>
                  <strong>For adults in our programs:</strong> members 18 and
                  older can ask Travis about their program, courses and events,
                  get help with their intake form, book or change a time with
                  their case manager, and check off next steps. Staff see the intake once
                  you send it. They don&apos;t read your chat.
                </li>
                <li>
                  <strong>Private pages:</strong> adults can open their own page
                  from a link we email them, with no account. The link lasts 30
                  days and the page closes on that device after 12 hours. Please
                  don&apos;t forward it. If it reached the wrong person, tell us
                  and we&apos;ll shut it off. We also email reminders about
                  appointments, steps and an unfinished intake, which you can
                  turn off on your page.
                </li>
                <li>
                  <strong>The exception is safety.</strong> If you&apos;re in one
                  of our programs and something you tell Travis suggests that you or someone else may be in danger, it
                  sends our team a short note so a person can follow up.
                </li>
                <li>
                  What you type, and the case details Travis needs to answer, go
                  to our AI provider, Anthropic. If you&apos;re in one of our
                  programs, you can delete your chat at any time.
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
                Every update, weekly course reminder and weekly LULA email has an
                unsubscribe link that works without signing in. You can also
                reply to any email or write to {CONTACT_INFO.email}. Course
                reminders can be turned off on your profile, and the LULA email
                on your family page. We still send emails about something you
                signed up for, like a receipt or an appointment. If you give us
                a phone number, we may call or text you about what you asked
                for. Tell us to stop and we will.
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
                guarantee absolute security. Before we keep a document you upload, we may have a
                virus-scanning service check it. We take hidden details, like
                where it was taken, out of photos you upload.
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
                <li>
                  <strong>Delete your posts:</strong> you can delete your own
                  wall posts and replies at any time with Delete. That removes
                  any file attached to them too.
                </li>
              </ul>
              <p className={`${p} mt-4`}>
                To ask for any of these, email{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className={link}>
                  {CONTACT_INFO.email}
                </a>{" "}
                or reach us through our{" "}
                <Link href="/contact" className={link}>
                  contact page
                </Link>
                . A parent or guardian can ask on behalf of a member under 18.
                We may need to confirm it&apos;s you before we act. To review or
                change your Learning Network details, ask your
                organization&apos;s admin or write to us.
              </p>

              <h3 className={h3}>How long we keep information</h3>
              <p className={p}>
                We keep your information while your account is open or while
                you take part in our programs. When you ask us to delete your
                account, we delete your account details, progress, journal,
                posts, replies and certificates, except records the law
                requires us to keep, such as donation records for tax
                purposes. If a parent or guardian says no to a teen joining,
                the teen can&apos;t get in, and we delete the account if they
                ask.
              </p>

              <h2 id="cookies" className={`${h2} scroll-mt-28`}>Cookies and Tracking</h2>
              <p className={p}>
                We use cookies only to make the site work: to keep you signed
                in, to remember a class invite link you opened, to keep your
                private page open for 12 hours, to remember which school and
                grades you picked on LULA, and to remember for a day that someone entered a birth
                date under 13. Your browser also stores settings and
                progress on that device, like LULA points, how much free time a
                visitor has used on LULA today, a journal entry you
                haven&apos;t sent yet, and that you closed the cookie note. It
                briefly holds error reports until they can be sent. We count page
                visits with Vercel Web Analytics, which doesn&apos;t use cookies,
                doesn&apos;t follow you to other sites, and only gives us totals,
                like how many people visited a page; private parts of links
                (like a parent&apos;s consent link) are removed before counting.
                We don&apos;t use advertising trackers.
              </p>
              <p className={p}>
                The map on our contact page comes from Google, and sponsor
                videos come from YouTube or Vimeo. They load only when you tap
                them, and those companies may then set their own cookies. When
                you pay, Stripe sets cookies to take the payment and stop fraud.
                You can control cookies in your browser settings; turning them
                off will sign you out.
              </p>
              <h3 className={h3}>Do Not Track</h3>
              <p className={p}>
                Our site doesn&apos;t change how it works when your browser
                sends a Do Not Track signal, because we don&apos;t track you
                across other websites and don&apos;t let advertisers do so on
                ours.
              </p>

              <h2 className={h2}>Children&apos;s and Teens&apos; Privacy</h2>
              <p className={p}>
                Some of our programs serve minors. Learning Network members
                must be 13 or older. Members under 18 need a parent or guardian
                to give consent, by email or from their own account, before
                they can take part. We
                don&apos;t knowingly collect personal information online from
                children under 13 without a parent or guardian: if someone
                signs up and enters a birth date under 13, we don&apos;t create
                the account or keep the birth date. LULA works differently, and
                it&apos;s described below.
              </p>
              <p className={p}>
                <strong>If you&apos;re under 18:</strong> you can delete
                anything you posted on the member wall with Delete, and you can
                ask us to remove anything else you posted by emailing{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className={link}>
                  {CONTACT_INFO.email}
                </a>
                . Removing a post takes it off our site; it can&apos;t remove
                copies someone else already made.
              </p>
              <p className={p}>
                Children ages 6 to 12 take part in Stories from My Future in
                person, through our events and with a parent&apos;s
                involvement. They don&apos;t create accounts for it.
              </p>
              <p className={p}>
                <strong>LULA</strong> (4everforward.net/lula) can be tried
                without an account at any age, for a few minutes a day. To
                keep playing, a kid needs a free account. Without one, points,
                outfits, the made-up player name and how much of that time was
                used stay in that browser&apos;s own storage, and we
                don&apos;t receive them. The first time a kid signs in on the
                same browser, we ask if that play was theirs. If they say yes, it moves into their account. An account needs a parent or guardian, who
                makes their own first and then one for each kid, in
                kindergarten through age 17. The parent or guardian confirms
                their email and gives permission, and then the kid can sign in.
                We email them what they agreed to and how to undo it. Classes
                with educators, tutoring, prizes and meeting other kids stay
                closed until we&apos;ve also talked with them and made sure
                it&apos;s them. From the parent or guardian we keep a name, an email, a
                phone number if they give one, when they agreed, and a short
                note on how we made sure it&apos;s them. We check their date of
                birth and don&apos;t keep it. For the kid we keep a first name
                or nickname, a date of birth, a grade, a sign-in name, their
                points, outfits, course progress and games, and a list of what
                they did on LULA, which we delete after a year. No email or phone number is
                asked for. The parent or guardian can see that list and any
                note an educator writes home, get it by email each week, switch
                things off, or delete the account at any time. They can also
                invite another adult by email. We keep that adult&apos;s name
                and email, and they see nothing until they confirm the address
                and say yes. An adult invited to follow along sees how the kid
                is doing, but not who their friends are. One invited as another
                parent or guardian can also change things after we&apos;ve
                talked with them. The first parent can remove them at any time.
              </p>
              <p className={p}>
                In LULA, a kid can read out loud and see which words were
                heard, or spell a word out loud and see the letters fill in. The microphone is on only after they
                tap the button, and the browser asks first. We never receive,
                record or keep the sound. Some browsers turn speech into words
                on the device. Others may send the sound to the company that
                makes the browser, such as Apple, Google or Microsoft, under
                that company&apos;s own privacy policy. We keep that kind
                switched off until a parent or guardian turns it on in their
                account. For a kid with an account, we save how each of the
                lesson&apos;s own words went, such as read, spelled, missed or
                tapped for help, and never anything else they said.
              </p>
              <p className={p}>
                With their parent or guardian&apos;s okay, a kid can join a
                friend&apos;s room with a code. In a
                room, other players see only a player name, an outfit, a drone,
                where the player is standing and phrases picked from a set
                list. We keep a record of who opened and joined each room, and
                of any report a player sends us, so we can look into a safety
                concern. Players can&apos;t upload photos or video.
              </p>
              <p className={p}>
                Two members ages 13 to 17 can type messages to each other
                after both agree to be friends, and only while a parent or
                guardian of each has messages switched on. We keep who is
                friends with whom. We check each message automatically for
                things like links, phone numbers and slurs, and delete
                messages after 30 days. Our staff read them only when a member
                reports a problem. A report keeps a copy of up to 40 recent
                messages.
              </p>
              <p className={p}>
                Voice on LULA is only for friends in the same room, and it is
                off until a parent or guardian of each switches
                it on. The sound goes
                between those friends through a relay service, so
                players can&apos;t see each other&apos;s internet address. We
                don&apos;t record it or listen to it. When a member sends in a
                game they built, we keep the game and show it with their made-up
                player name if we approve it. We also keep which educators and
                videos a member follows or cheers.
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
                As a nonprofit, we may not be covered by the California Consumer
                Privacy Act (CCPA), but we honor its main rights for everyone,
                wherever you live: you can ask what personal information we
                have about you and ask us to delete it, as described in Your
                Rights and Choices. We do not sell or share personal
                information for advertising. California residents under 18
                also have the right described in Children&apos;s and Teens&apos;
                Privacy to remove what they posted.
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
                  Email:{" "}
                  <a href={`mailto:${CONTACT_INFO.email}`} className={link}>
                    {CONTACT_INFO.email}
                  </a>
                </p>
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
