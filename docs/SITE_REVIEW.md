# Site review: baseline (December 1, 2026)

The public site at 4everforward.net, reviewed before the redesign as eleven readers would see it. Each later review is compared with this list, item by item. "Fixed in" names the release that addressed it.

## Grant writer (IT workforce, CTE, digital equity)
- No problem statement with local data. **Release 2**
- "Free for qualifying participants" with "qualifying" never defined. **Release 2**
- "Walk out certified" and other credential promises. **Fixed in Release 1**
- Invented quotes under "Not promises. Proof." (one reused under two names). **Fixed in Release 1**
- Google.org, Microsoft Philanthropies and LAUSD shown as partners without agreements. **Fixed in Release 1**
- No theory of change on the site. **Release 2**
- A 70/15/10/5 budget split that was a code fallback. **Fixed in Release 1**
- One founder, no board, Gmail address, Inland Empire phone. **Release 2 (needs TJ's facts)**
- Firearms, theme parks and IT services read as low focus. **Release 1 moved firearms off the front**
- The Learning Network, the most fundable asset, never mentioned. **Fixed in Release 1**

## Workforce program officer
- No dates, places or seats. **Release 2 and 6**
- Tech+ wording inconsistent; voucher coverage unclear. **Wording fixed in Release 1; coverage needs TJ**
- No training-provider (ETPL) status stated. **Release 2**
- Security Path implied a credential it doesn't give. **Fixed in Release 1**
- E-waste "data disposal" claim. **Fixed in Release 1**
- No eligibility, documents or supportive services. **Release 2 and 6**
- No nondiscrimination or accessibility statement; Terms was a dead link. **Terms fixed in Release 1; statements Release 2**
- "Virtual programs available nationwide" with nothing behind it. **Fixed in Release 1**

## Partner organization director
- The free course offer for organizations wasn't linked anywhere. **Fixed in Release 1**
- "We talk cost case by case." **Release 1 added what's free and what's priced**
- No host checklist for sessions. **Release 7**
- Proof was family apps, not organization work. **Fixed in Release 1 (Our work)**
- "25+ Partner Orgs Strong" read as a result. **Fixed in Release 1**
- No "offer courses to our members" option on the form. **Fixed in Release 1**
- Youth safety not described. **Release 2**

## Donor
- No financials to back "every dollar is tracked". **Release 2 (needs TJ)**
- "A career for $200." **Fixed in Release 1**
- Goal numbers that count up like achievements. **Fixed in Release 1**
- Dead social links, wrong map, 404 Terms. **Fixed in Release 1**

## OpenWorks reviewer (OpenAI)
- No portfolio of problems solved with AI. **Fixed in Release 1 (Our work)**
- Help for local organizations buried under "Tech for Organizations". **Fixed in Release 1**
- Travis described three ways with unverified privacy promises. **Fixed in Release 1**
- Site looks unfinished for a technical organization. **Releases 3 to 8**

## Local small-business owner
- Nothing said the help was for businesses too. **Fixed in Release 1**
- No idea what a first visit looks like or costs. **Fixed in Release 1**

## Maya, 13
- Nothing for her age on the youth page. **Fixed in Release 1 (third door)**
- The course syllabus reads like school; no start button for learners. **Release 6**
- XP, levels and the machine aren't mentioned. **Release 1 (youth door); Release 6 (syllabus)**

## Deshawn, 16
- "What do I actually get?" not answered. **Release 6**
- No dates or place. **Release 2 and 6**
- Apply form forgets the program and asks a lot. **Release 6**

## Parent of a 14-year-old
- Nothing fits a 14-year-old. **Fixed in Release 1**
- No safety information (screening, supervision, consent). **Release 2**
- Confirmation email promised but never sent. **Release 6**
- Old sign-up lets a teen join with no age check or parent step. **Release 6**

## 38-year-old dad
- "Ongoing" with no hours per week. **Release 6**
- Free online course not linked from Father Forward. **Fixed in Release 1**
- Can't pick the fathers' track and a training program together. **Release 6**

## Parent of a child with an IEP
- No word on what happens to an uploaded IEP. **Release 1 added a note; full answer needs TJ**
- No "not legal advice" note. **Fixed in Release 1**
- New tab opens without warning. **Fixed in Release 1**

## Accessibility (WCAG 2.2 AA)
- Menus open on mouse hover only. **Release 1**
- No skip link; faint focus outlines. **Release 1**
- Animations ignore "reduce motion". **Release 1**
- Form labels not tied to fields; errors as pop-ups. **Release 6 and 7**
- Gold and grey text failing contrast on light backgrounds. **Release 4 (new tokens)**

---

# Final review (December 1, 2026, after Releases 7 to 9)

Read on the live site as each of the eleven readers, item by item against the
baseline above.

## Fixed

Credential promises, invented quotes, unconfirmed partners, the budget split,
counting-up goals, dead links and Terms, the local problem statement and
theory of change (For funders), the Learning Network front and center, a
portfolio of real organization work (Our work), tech help for organizations
and small businesses up front, something for every age, the not-legal-advice
note and new-tab warnings, the host checklist, the "offer our courses" form
option, the free online course linked from Father Forward, nondiscrimination
and accessibility statements, and form labels with announced errors.

Fixed after this review: the donate amounts no longer claim specific costs
(the $200 exam fee and $1,000 month of training), "and the trades" no longer
reads as available today, Travis is described as in development everywhere,
and the Contact page's reply time and AI-sorting wording match the rest of
the site.

## Needs TJ's facts

- What "qualifying" means, and whether the Tech+ exam fee is covered.
- Next dates, place, seats and hours per week for each program.
- ETPL (training provider list) status.
- Board and leadership names, a Form 990 or budget, a Los Angeles phone
  number and a domain email address.
- Background checks for staff, mentors and volunteers who work with youth.
- What Marigold does with an uploaded IEP: who processes it and how long
  it's kept.
- Who makes CommonGround, and its privacy summary.
- The reviewer for the course standards maps ("[pending credentialed
  reviewer]").
- The About page in TJ's own words (questions in `docs/ABOUT_QUESTIONS.md`).

## Still to clean up

- One sign-up path: /portal/signup, /network/forever-forward/join and the
  enroll form overlap; "Sign in" should open a sign-in page.
- The enroll form says "Choose one program" while Father Forward includes the
  training.
- Networking Live says "For adults" and also "bring a kid".
- The Father Forward course mixes 2023 and 2025 wage data, and its help-desk
  "A+" claim needs a source; both syllabi's glossaries repeat terms.
- The three event series pages share one structure but not one template.

## Next

Run `docs/VISITOR_TEST.md` with one teen, one parent and one business owner,
then fix what they hit, most common first.
