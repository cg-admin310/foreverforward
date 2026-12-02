# Compliance review: Learning Network and site (December 2, 2026)

A review of the Learning Network (member sites, courses, events, community)
and the public site for privacy, youth safety, accessibility and security.
This is a working checklist, not legal advice: the Privacy Policy, Terms and
Accountability pages are still drafts for a lawyer to review.

Laws and standards checked: COPPA (under 13), CalOPPA (privacy policy
contents), California SB 568 (minors removing what they post), CCPA/CPRA
(nonprofits are generally exempt; we honor the main rights anyway), CAN-SPAM,
California's "reasonable security" law (Civ. Code 1798.81.5), and WCAG 2.2 AA
(the usual measure for ADA and Section 504 reviews).

## Fixed and live (commit 9557a8c)

Security
- Removed `/api/test-invoice`, a public link that created and sent a $999
  Stripe invoice.
- The Travis API (participant chat history) is staff-only.

Teens and consent
- The age question is neutral (no hint of the right answer). An under-13
  answer is remembered for a day, so changing the year doesn't get around it,
  and the birth date isn't kept.
- "Add member" is for adults only: the admin confirms the person is 18 or
  older, and it refuses anyone whose account says they're under 18. Teens
  always go through the join page and a guardian.
- The program portal's sign-up checks adulthood on the server.
- If the guardian email fails, the teen is told, and admins have a
  "Send email again" button. A guardian's "no" can't be overridden by an
  admin, and it closes access even after an earlier yes.
- The guardian page and email say what leaders can see, that lessons can be
  reworded by AI, how to ask for deletion, and that saying yes accepts the
  Terms and Privacy Policy for the teen. The sign-up form says the same.

Privacy
- The wall and discussions show first name and last initial (what the policy
  and the guardian email promised).
- Deleting a post deletes its uploaded files.
- Unsent journal drafts are cleared from the browser at sign-out (shared and
  library computers).
- Page-visit counts no longer include guardian tokens, class codes or
  anything after `?` in an address.
- Certificates never fall back to part of an email address.
- Privacy Policy now matches the code: everything collected (including youth
  program details, learning preferences, attendance, certificates, follow-up
  questions, error reports, the demographic categories), what partner
  organizations see, every place AI is used, the actual cookies and browser
  storage, the Google Maps embed, a Do Not Track statement, how long we keep
  things, minors' right to remove posts, and a privacy email.
- Terms now cover partner organizations, AI rewording, pay and career
  figures, copyright complaints, governing law and full contact details.

Accessibility (WCAG 2.2 AA)
- Partner colors are adjusted just enough that text on them reaches 4.5:1.
  Links and focus outlines use a readable shade. Settings show the adjusted
  shade when it changes.
- Member site: skip link, main landmark, visible focus on org-colored
  headers, full-strength nav text, account menu rebuilt as a simple
  disclosure, policy links in the footer.
- Course players move focus to the new step; scrolling respects "reduce
  motion".
- Every member page has its own title. Form borders are darker, reply
  controls are larger and visible on phones, and errors are announced.
- New page: /accessibility, linked from every footer.

Member sites
- Added the missing classes page the "Start here" checklist links to.
- The checklist counts a partner's own courses.
- The facilitator training course is no longer in the public listing.
- Creating an organization can't leave it without an admin.

## Needs your facts or a lawyer

1. **Email sender.** Guardian, invite and reminder emails go through Resend.
   Check that `EMAIL_FROM_ADDRESS` is set in Vercel to an address on a domain
   verified in Resend. Without it, the code falls back to a Gmail address,
   which Resend rejects, and every guardian email fails (teens are now told,
   but they can't get in until an admin records a paper form).
2. **Lawyer review** of the Privacy Policy, Terms and Accountability pages,
   including whether adults and teens should share one wall on the Forever
   Forward member site (today they do, with first name and last initial).
3. **Copyright agent.** To get the DMCA "safe harbor" for what members post,
   register a designated agent with the U.S. Copyright Office (about $6) and
   add it to the Terms. The Terms have an email contact for now.
4. **Retention periods** for each kind of data, if you want numbers in the
   policy (it now says "while your account is open, and deleted on request").
5. **AI providers.** Confirm what Anthropic (and OpenAI, used for sorting
   form messages) keep and for how long, before naming them in the policy.
6. **Stories from My Future (ages 6 to 12).** If children type anything that
   reaches an AI service, that is a COPPA question for counsel.
7. **Fundraising.** California Registry of Charitable Trusts number, any
   other states where you ask for donations, a refund policy, and how donors
   cancel a monthly gift (the thank-you email doesn't say yet).
8. **Background checks** for adults who lead teen classes: the Accountability
   page makes no claim until you confirm your policy.
9. **K-12 schools.** If courses are offered to schools for classroom use,
   California's student-privacy law (SOPIPA) may apply.

## Still to build (ranked)

1. Account page for members: change name, email and password; leave an
   organization; delete my account. Plus a staff "delete member" action that
   removes posts, journal, certificates and files. (Today deletion is by
   email request, done by staff in the database.)
2. Dialogs that hold keyboard focus: course outline drawer, game "Moment",
   lesson picker, present mode. (Listed as a known gap on /accessibility.)
3. Course builder: "awards a certificate" switch, cover image upload, and an
   alt-text field for lesson pictures.
4. Reports: a count of open reports on Manage, and an email to org admins
   (and staff, for orgs with teens).
5. Emails: one-click unsubscribe for course reminders and the newsletter,
   one reminder per member, and a scheduled job for reminders (none is set).
6. Calendar: edit an event, confirm before deleting, "add to calendar" file.
7. Plain-language errors everywhere (some actions still show database
   messages).
8. Smaller: guardian link expiry and a check that the guardian email isn't
   the teen's own; focus ring on the dark course-player stage; "more time"
   option for timed lab challenges; discussions empty state for members who
   can't post.
