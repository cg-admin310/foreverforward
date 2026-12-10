# Grant kit: Forever Forward signature courses

Everything a grant writer needs to describe **The Father Forward Project** and
**Tech Ready Youth**, and everything a partner organization needs to run them
under a grant. Each file is a working draft: fill the `[brackets]`, delete what
doesn't apply, and keep the numbers you report tied to the network's own
reports so they can be checked.

| File | Use it for |
| --- | --- |
| [logic-model.md](logic-model.md) | The "theory of change" section most applications ask for |
| [evaluation-plan.md](evaluation-plan.md) | How outcomes are measured, by whom, when, and from which report |
| [funder-crosswalk.md](funder-crosswalk.md) | What each kind of funder asks for and where the network produces it |
| [partner-agreement-template.md](partner-agreement-template.md) | Agreement between Forever Forward and an organization that runs a course |
| [data-sharing-template.md](data-sharing-template.md) | Who can see which learner data, for grant reports and school partners |
| [employer-advisory-review.md](employer-advisory-review.md) | Form for local employers to review the course (CTE funders expect this) |
| [pilot-kit.md](pilot-kit.md) | Plan, consent form, run sheet and data checklist for the first class at a site |
| [pilot-report-template.md](pilot-report-template.md) | Report to write after the first class of each course |

## Where the facts live

- **Course outline, objectives, hours and standards table:** the public syllabus
  at `/network/courses/<course>` (no sign-in) and its PDF.
- **Facilitator guide and worksheets:** Manage > Courses > the course > Guide.
- **Outcomes:** Manage > Reports (each organization) and `/learning-network/outcomes`
  (Forever Forward staff), with CSV and a one-page PDF for any class and date range.
- **Pay and certification figures:** `scripts/network-content/career-facts.ts`,
  each with its source and the date it was checked. Re-check every spring.
- **Program facts about Forever Forward:** `lib/data/programs.ts` only.

## Words to use, and not

| Say | Don't say |
| --- | --- |
| "aligned to" the California ICT standards / CompTIA Tech+ areas | "approved by", "certified by", "accredited" |
| "introduces all six CompTIA Tech+ exam areas" | "prepares you to pass Tech+" |
| "N class sessions, about N hours of class time" (time on online steps reported separately) | "self-paced", or one hours number that adds class time and online time together |
| "skill gain from pre-test to post-test on the same objectives" | "learning gain" without saying how it was measured |
| "free for the people in it; enrollment opens when a class is funded" (instructor-led programs) | "free for everyone", "free for people who qualify" (no criteria are published) |

## Before an application goes out

1. A credentialed reviewer (a California CTE teacher in the ICT sector, or a
   CompTIA-certified instructor) checks the standards table and signs the
   reviewer line in the syllabus PDF.
2. Re-check the figures in `career-facts.ts`.
3. Pull the latest outcomes report and use its numbers exactly.
4. Counsel reviews the partner agreement, the data-sharing template and the
   demographics settings. **None of these files are legal advice.**
5. For workforce-board (WIOA) voucher funding, Forever Forward must be listed on
   California's Eligible Training Provider List (registration in CalJOBS, and
   approval or a verified exemption from the Bureau for Private Postsecondary
   Education). That filing is separate from this kit.
