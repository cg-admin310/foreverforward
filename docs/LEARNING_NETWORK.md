# Forever Forward Learning Network

A multi-organization learning network that lives in this app under `/network`.
Forever Forward and each partner organization get a branded landing page, a
branded sign-up / sign-in window, and a private member site (wall,
discussions, calendar, courses).

## Turning it on

1. **Database.** Paste `supabase/migrations/019_learning_network.sql`, then
   `supabase/migrations/020_signature_courses.sql`,
   `supabase/migrations/021_launch_safety.sql`, then
   `supabase/migrations/022_fundable_cohorts.sql`, into the Supabase SQL
   editor, in that order. They only add `net_*` tables and columns and a
   `network` storage bucket; nothing outside the network changes, and all four
   are safe to re-run. 021 turns on "Teens 13 to 17 can join" for the host
   org only; switch it on for a partner in their **Site & branding** when they
   serve teens. 022 adds what classes, grant reports and the syllabus need
   (see "Migration 022" at the end of this page).
2. **Content.** Run the seed once. It creates the Forever Forward host
   organization, the 17 shared lessons, and the three courses (The Father
   Forward Project, Tech Ready Youth, and Leading a Forever Forward Course for
   facilitators). It is safe to re-run.

   ```bash
   npx tsx scripts/seed-network.ts --admin=you@example.com
   ```

   `--admin` makes an existing member the host org's admin. Forever Forward
   staff don't need it: staff can manage every organization.
   `--sync` rewrites the two Forever Forward courses from
   `scripts/network-content/` (chapters, steps, sample sponsors). Steps are
   matched by stable keys, so members' progress and journals are kept. It
   also brings the shared lessons up to date with their content files (text,
   key points, quiz). A lesson that hasn't changed is left alone; one that has
   loses the versions the lesson engine wrote from its old text.
   `--partners` adds Boyz II Excellence and Eve's Garden of Wellness with
   their own courses (Money Moves, College Bound; Breathe, What to Expect at a
   Sound Session). Their lessons, courses and offerings are written through
   the same save functions a partner admin's builder uses
   (`lib/network/course-write.ts`), so they follow the same rules. Content
   lives in `scripts/network-content/partners/`. Safe to re-run; add `--sync`
   to rewrite them from the content files.
   `--demo` adds a sample partner org and test logins. Use it on a test
   database only.
3. **Lesson rewriting.** Set `ANTHROPIC_API_KEY` in the environment. Without
   it everything still works, but members only get the plain version of each
   lesson (plus any version that was already written and cached).
4. **Its own address (optional).** Point `partners.<your domain>` at this
   deployment. On that host the network is the root, so
   `partners.<your domain>/acme` is the same page as `/network/acme`. To use a
   different host name, set `NETWORK_HOST` to it.
5. **Sign-in links.** In Supabase, **Authentication → URL Configuration →
   Redirect URLs**, add `https://<your domain>/network/*/reset-password`
   (and `https://partners.<your domain>/*/reset-password` if you use step 4).
   Password reset emails and member invites land there; without it Supabase
   sends people to the site's home page instead and the link does nothing.
6. **Email.** Set `RESEND_API_KEY` so parent and guardian emails go out.
   Without it, teens still wait for consent but nobody is emailed; an org
   admin can record a signed paper form instead (see below). Password resets
   and invites are sent by Supabase itself; its built-in sender allows only a
   few emails an hour, so set up custom SMTP under **Authentication → Emails**
   before inviting a group. When an invite can't be emailed, the admin is
   given a one-time link to send themselves.
7. **Weekly reminders (optional).** Set `CRON_SECRET` and have a scheduler
   (Vercel Schedules or any cron) call `GET /api/network/reminders` once a
   week with `Authorization: Bearer <CRON_SECRET>`. It emails adults who
   turned on reminders in their profile and haven't been back in a week (at
   most 200 a run). It never emails anyone under 18. Add `?dry=1` to see who
   would get one without sending. Needs `RESEND_API_KEY`.
8. **Check it.** `npm run check:content` and `npm run check:scenes` check the
   course files and the scenes without a database (objectives and hours on
   every chapter, every test question tied to an objective, reading level,
   program facts and pay figures with sources, every scene task reachable).
   `npx tsx scripts/smoke-network.ts` checks that every course
   in the database can be taken (steps point at real lessons and scenes,
   every quiz has a right answer, Forever Forward courses are free), then
   loads the public pages signed out and checks that private pages and
   downloads refuse a stranger. Add `--base https://<your domain>` to check
   the live site, or `--no-http` for the content checks only. It only reads.

## Where things are

| Who | Where |
| --- | --- |
| Forever Forward staff | Admin sidebar, **Learning Network** (`/learning-network`): add, pause, and open any organization; partner requests, outcomes, step feedback, error log, scene gallery |
| Anyone | `/network`: every organization and course on the network |
| Anyone | `/network/courses/<course>`: public syllabus with objectives, hours and standards, plus a PDF |
| A new organization | `/network/join-the-network`: ask to join; staff approve at `/learning-network/requests` |
| A learner with a class link | `/network/<org>/class/<code>`: joins the class after sign-in or sign-up |
| An org's public page | `/network/<org>`; sign up at `/network/<org>/join`, sign in at `/network/<org>/sign-in` |
| Members | `/network/<org>/home`, `/discussions`, `/calendar`, `/courses`, `/profile` (how I learn) |
| Org admins and instructors | `/network/<org>/manage`: members, courses, lesson library, sponsors (admins), site and branding |

Roles inside an org: **member**, **instructor** (builds courses and lessons,
posts events), **admin** (also manages members, the catalog, and branding).

## How courses are put together

- A **lesson** teaches one idea in plain, audience-neutral language. Lessons
  live in a library and can be reused in any course. Forever Forward can share
  its lessons and courses with every partner.
- A **course** is an ordered path of **sections**, **lessons** and up to four
  **sponsor pages**. Sections
  are written to the course's audience (fathers, teens); lessons come from the
  library. The Father Forward Project and Tech Ready Youth use the same ten
  lessons with different sections.
- A course can have an optional pre-test, final exam, and post-test. A lesson
  can have an optional quiz.
- An **offering** is a course in one org's catalog: self-paced or with an
  instructor, free or priced, with optional dates. Paid enrollments wait until
  an org admin marks them paid; there is no online card payment yet.

## Sponsors

Every organization keeps its own sponsor list on **Manage > Sponsors** (admins
only): name, logo (plus an optional version for dark backgrounds), two colors,
a typeface picked from a built-in list (brand fonts are licensed), a short
message and a link. The form shows the sponsor page as members will see it.

- **Partners** place a sponsor's page anywhere in a course they build, up to
  four per course and one page per sponsor. Sponsor pages can't go in Forever
  Forward courses, and they aren't carried over when a course is copied.
  Deleting a sponsor removes its pages from the org's courses.
- **Forever Forward** puts sponsors in the four slots of each signature course
  (see below). Only real sponsors who have agreed and sent their own files
  should replace the sample ones.

## Forever Forward signature courses

The Father Forward Project and Tech Ready Youth use a format only the host org
can create (`net_courses.tier = 'signature'`, enforced by a database trigger
and in `saveCourse()`):

- **Chapters**, each opening on the course's own voice, with an optional cover
  photo, a sponsor slot, and notes for whoever leads it in person.
- **The loop** for every lesson: the course talks to the member, a hands-on
  3D scene ("See it"), the shared lesson on plain paper, the course picks the
  thread back up and points at the career, then a private reflection.
- **Missions** with a checklist, and a **journal** (`/learn/<id>/journal`)
  that collects every answer. Journals are private to the member.
- **Sponsors**: up to 4 slots per course. A chapter's sponsor takes over that
  chapter's scenes (name, colors, logo, typeface and kind of business: a store
  sponsor gets registers and a stockroom on the network map, a restaurant gets
  a kitchen) and gets one restrained sponsor page. Empty slots fall back to
  Forever Forward. Staff can preview any scene with any sponsor. Forever
  Forward admins add sponsors and swap who holds each slot on **Manage >
  Sponsors**; members see the change the next time they open that chapter.
- Partners can **offer** these courses but not copy or edit them, and they are
  always free.
- **Tech Ready Youth is a game** (`net_courses.game_mode`): points for every
  step, quiz and scene task, levels from Starter to Future builder, a chapter
  badge and a part for the member's 3D machine at the end of every chapter,
  and a timed boss challenge closing most chapters. Points are awarded on the
  server, once per reason (`net_xp_events`), so repeating a step earns nothing.
  A class leaderboard shows first names and last initials within one offering;
  an org admin can turn it off under the course's Price & schedule.
- **The Father Forward Project has a career ladder** instead of points: help
  desk, network technician, security and data center, systems engineer, and
  your path forward, each lighting up when its chapter is finished. Rules for
  both live in `lib/network/game.ts`.

Scenes live in `components/network/scenes/` (three.js through React Three
Fiber, loaded only when a scene appears). Each one is drawn from a small data
model that also draws a flat, keyboard-friendly diagram, which is used when a
device has no 3D or asks for less motion, or when someone picks it. Add
`?view=diagram` to any course URL to start in diagram view.

| Scene | Used in | What it teaches |
| --- | --- | --- |
| `plug-in-bench` | Father Forward (desk), Tech Ready Youth (`set: "creator"`, a streaming setup) | Ports by their real shape, which plug goes where, wired versus Bluetooth and Wi-Fi |
| `network-map` | Both | Internet to modem, router, switches and devices; what goes dark when a link breaks |
| `speed-lab` | Both (`audience: "teen"` or `"adult"`) | Download versus upload, bits versus bytes, sharing a line, and why a download causes lag |
| `message-journey` | Both | Addresses, DNS, packets, shared Wi-Fi and private tunnels |
| `orbit` | Tech Ready Youth | Low versus high orbit and the delay each adds |
| `exploded-computer` | Both (`device: "laptop"` or `"phone"`) | CPU, memory, storage and the rest, and what a spec sheet means |
| `data-center` | Both | Where the cloud physically is: racks, cooling, power and backup |
| `spot-the-fake` | Both | Checking senders and links, and sorting real messages from scams |
| `teach-the-machine` | Both | How AI learns from examples, what lopsided examples do, and how it's fooled |
| `next-word` | Both | How a chatbot picks the next word, and why it can sound sure and be wrong |
| `robot` | Tech Ready Youth | Sense, think, act: wiring sensors to motors with simple rules |
| `printer-3d` | Tech Ready Youth | Slicing a model into layers, and trading speed, strength and supports |
| `code-steps` | Both (How software gets made) | Putting instructions in order, loops, and finding the bug |
| `data-table` | Both (Data and databases) | Rows, columns, and asking a table a question |

Every scene has at least two things to tap or drag inside the 3D view, and
every task can also be done by keyboard in the Diagram. The staff scene
gallery (`/learning-network/scenes`) shows each scene with either course's
colors and a sample sponsor. Scene wording is moving into a `copy.ts` per
scene, ready for translation (all but `spot-the-fake` are done). The look
every scene, page and PDF follows is in `docs/ART_DIRECTION.md`.

Any scene with `challenge: true` in its config runs as a timed chapter
challenge.

The 3D models are built to real proportions (a 14" laptop, a 24" monitor),
cables run from each device's own socket and end in a plug shaped for its
port, and the camera pulls back on narrow screens so a whole scene fits on a
phone. The course address carries the current step (`#<step id>`), so a
refresh keeps your place and a facilitator can send the group a link straight
to one scene.

Content lives in `scripts/network-content/` (`father-forward.ts`,
`tech-ready-youth.ts`, `facilitator-course.ts`, `lessons.ts`,
`lessons-future.ts`, `tests-*.ts`, `career-facts.ts`, `sponsors.ts`). Each
chapter carries its objectives (with standards codes from
`lib/network/standards.ts`), self-paced and led minutes, and a facilitator
guide (60- and 90-minute plans, debriefs, worksheet). Each course carries a
version and a change list; a class records the version it ran. To start a
new course, copy `_template.ts` and follow `docs/NEW_COURSE.md`. Lines marked
`STORY` are where one of TJ's own stories would land harder. The sample
sponsors are invented and labeled as samples; replace them with real sponsors
once a sponsor has agreed and sent their own name, logo and colors.

## Certificates, plans and discussion

- **Certificates.** Finishing a course that awards one (both Forever Forward
  courses do) issues a certificate with a code like `FF-1A2B-3C4D-5E6F`. The
  member downloads it as a PDF from the finish screen
  (`/api/network/certificate/<enrollment>`). Anyone can check it at
  `/network/verify/<code>`, which shows only first name and last initial,
  because some holders are minors.
- **Plans.** Every reflection and mission compiles into the member's plan
  (My Path Forward Plan, My Future File), downloadable as a PDF from the
  journal and the finish screen (`/api/network/plan/<enrollment>`). Only the
  member can download their own.
- **Chapter threads.** Each chapter's mission has a "Talk about it" button that
  opens that chapter's discussion in the member's own org, created the first
  time someone uses it. Journals stay private; only what members post there is
  shared.
- **Sponsor report.** The Sponsors page shows, for each sponsor, how many
  members reached their chapter or page and how many of those finished the
  course, counted across every org offering it. Counts only, never names.

## Accounts, teens and moderation

Rules live in `lib/network/safety.ts`; the actions that use them are in
`lib/actions/network/membership.ts` and `community.ts`. This is a reasonable
starting point, not legal advice: have counsel review it before real minors
join.

- **Passwords.** "Forgot your password?" on every sign-in page sends a reset
  link to `/network/<org>/reset-password`, which also handles invite links.
  The forgot-password page says the same thing whether or not the email has
  an account.
- **Adding members.** Admins add people by name and email (**Manage >
  Members > Add a member**). New people get an email invite to set their own
  password; nobody types a starter password. If the invite can't be emailed,
  the admin gets a one-time link to send. Someone who already has a network
  account is added with their existing sign-in.
- **Age.** Everyone gives a date of birth when they join an org (existing
  accounts are asked once, the first time they join somewhere). Under 13
  can't have an account; younger kids take part through a parent or mentor.
- **Teens 13 to 17** can only join orgs with **Teens 13 to 17 can join**
  turned on, and need a parent or guardian's OK for each org. They give the
  guardian's name and email; the guardian gets a link
  (`/network/guardian/<token>`) to say yes or no, and the teen waits on a
  page that explains this. An org admin can instead record a signed paper
  form with **Record consent** on the Members page. Until then the membership
  can't be switched on.
- **Who can post.** In **Site & branding**, an org chooses whether everyone or
  only leaders (admins and instructors) can start posts and discussions.
  Members can still reply. The server enforces it, not just the buttons.
- **Reports.** Members can report any post or reply (the flag icon). Admins
  review them at **Manage > Reports** and either remove the post or keep it
  and close the report.
- **What other members see.** Leaderboards and certificates show first name
  and last initial only.

## When something goes wrong for a learner

- **A step only moves on when it has saved.** If a save fails (the
  connection dropped, or the site was updated while the page was open), the
  learner stays on the step and sees "That didn't save" with **Try again**.
  Quizzes keep the chosen answers. Nothing is marked done that the server
  doesn't have.
- **Reflections keep a draft on the device** (`localStorage`, key
  `ff-draft:<enrollment>:<step>`) until the server has the text, retry on
  their own, and restore the draft after a reload.
- **Lessons** that don't load offer **Try again**; a tailored version that
  stalls falls back to the plain lesson.
- **3D scenes** that fail (old phone, lost graphics context, code that didn't
  download) switch to the Diagram view with a one-line note. The step's
  Continue button never depends on the scene.
- **Error log (staff).** `/learning-network/errors`, linked from the Learning
  Network page: failed saves, lessons that didn't load and scenes that
  crashed, with the step, a coarse device description ("phone / touch /
  390×844") and the org. Reports that can't be sent while offline wait in the
  tab and go out when the connection is back
  (`lib/network/report-error.ts`, `lib/actions/network/errors.ts`, table
  `net_client_errors` in migration 022).

## Reporting

- **Roster download (org admins).** Each course's roster on **Manage >
  Courses** has a **Download CSV** button
  (`/api/network/report/<offering>`). One row per enrollment: name, email,
  enrolled date, status, progress, completed date, latest pre-test and
  post-test ("x of y"), best final exam score and whether it was passed,
  certificate code and last activity. Only admins of the offering's org and
  Forever Forward staff can download it. The file is UTF-8 with a byte order
  mark so Excel opens it cleanly, and cells that start with `=`, `+`, `-` or
  `@` get a leading apostrophe so a name can't run as a formula.
- **Network outcomes (staff).** `/learning-network/outcomes`, linked from the
  staff Learning Network page (`lib/actions/network/outcomes.ts`). Per
  organization (with each course in its catalog), per course across every org
  offering it, and a network total: enrollments, active in the last 30 days,
  completions and completion rate, certificates, and average pre-test,
  post-test and gain in percentage points. Test averages use only members who
  took both tests, with each member's first pre-test and latest post-test.
  Counts and averages only, never names.

- **Outcomes (org admins).** **Manage > Outcomes**: filter by course, class
  and dates, then download a CSV (one row per learner) or a one-page PDF for
  a grant report (`/api/network/outcomes`). Learners served, completions,
  certificates, attended and contact hours, skill gain per objective from
  pre-test to post-test, final exam tries, survey answers, and the 30- and
  90-day follow-ups admins fill in on the **Follow-ups** tab. Aggregates are
  computed in the database (`net_outcomes*` functions in migration 022).
- **Demographics.** Optional, adults only, off until an org switches it on in
  **Site & branding**. Every question has "prefer not to say", and reports
  show totals only, hiding any group under 5. Nothing is asked of anyone
  under 18.
- **Step feedback (staff).** `/learning-network/feedback`: switch on "Was
  this clear?" per course for a pilot, then see the steps with the most "no"
  answers.

Shared helpers (paging past Supabase's 1,000-row limit, CSV quoting) are in
`lib/network/reporting.ts`.

## Classes

An offering can have several **classes** (`net_cohorts`): a name, dates,
time zone, instructor, join code, roster and leaderboard. Learners not in a
class take the course at their own pace as before.

- **Make one.** **Manage > Courses > Classes > New class**. Pacing is
  either "all at once" or "as sessions happen", where a chapter opens once
  its session has started.
- **Sessions.** **Plan sessions** suggests one a week, one chapter each, with
  the minutes from the facilitator guide. Sessions go on the calendar for
  that class only. **Attendance** on each session records who came, which
  feeds attended hours.
- **Adding learners.** Paste names and emails or upload a spreadsheet
  (**Add learners**), or share the join code or link
  (`/network/<org>/class/<code>`). Someone signed out who opens the link is
  sent to sign up or sign in, then offered the class on their home page.
- **Dashboard.** Who's on which chapter, test results, attendance and who's
  stuck, plus a class CSV. Journals stay private.
- **Facilitator guide.** **Facilitator guide** on each Forever Forward course
  opens the guide without enrolling
  (`/network/<org>/manage/courses/<course>/guide`), with PDFs of the whole
  guide, each chapter, and the learner worksheets
  (`/api/network/guide/…`, `/api/network/worksheet/…`).
- **Present mode.** Admins and instructors open a course with `?present=1`
  (or the button in the player): full screen, large type, no names, and
  nothing saved to anyone's progress.
- **Facilitator training.** Finishing *Leading a Forever Forward Course*
  marks a member as a trained facilitator (`members.facilitator_trained_at`).
- **Tests.** The pre-test and post-test are taken once each. Until the final
  is passed it shows which objectives were missed, not the answers, and after
  two failed tries there is a 10-minute wait.

## New partners

- **Join request.** `/network/join-the-network` explains what a partner gets
  and the partner terms, and takes a request (with a hidden honeypot field
  against bots). Staff review it at `/learning-network/requests`; approving
  creates the org's site and invites the contact as its admin (or shows a
  one-time link when email isn't set up). The agreement time is recorded.
- **Start here.** **Manage > Start here** is a launch checklist that ticks
  itself off: add a course, turn on teen membership if needed, name an
  instructor, take the facilitator course, create a class, plan sessions,
  bring learners in. It also has a flyer and a parent letter to print
  (`/api/network/partner-kit/<org>/flyer`, `…/parent-letter`).
- **Grant kit.** `docs/grants/`: logic model, evaluation plan, funder
  crosswalk, partner agreement and data-sharing templates, employer advisory
  review form, pilot report template.

## Migration 022

Additive and re-runnable. It adds:

- Course structure: objectives, contact and led minutes, and a guide on
  chapters; alignment, public syllabus, version, change list and the
  step-feedback switch on courses; stable keys and objectives on questions;
  glossary and keys on lessons.
- Classes: `net_cohorts`, `net_attendance`, class and chapter links on
  events, a class on enrollments.
- Evidence: `net_item_completions` with `net_complete_item()` (dated step
  completions, safe across two tabs), objective scores and time on attempts.
- People data: `net_member_demographics`, `net_surveys`, `net_followups`,
  `net_step_feedback`, the org's demographics switch, and members'
  facilitator-trained date and reminder choice.
- Operations: `net_client_errors`, `net_org_requests`, and contact hours and
  the alignment line on certificates.
- Report functions: `net_outcomes`, `net_outcome_learners`,
  `net_outcome_scope`, `net_outcomes_breakdown`, `net_outcome_comments`,
  `net_step_feedback_report`.

After pasting it, run the seed with `--sync` once, before any funded class
starts: the first sync after question keys arrive re-creates question ids.
Renaming a step, question or objective key later loses that item's progress.

## The lesson engine

Separate from courses on purpose (`lib/network/engine.ts`,
`app/api/network/adapt/route.ts`). When a member reaches a lesson they pick a
**style** (plain, visual, story, step by step) and a **lens** (sports,
nursing, trucking, or anything they type), see a sample, and choose. The
engine rewrites that one lesson, keeping every key point listed on the lesson
so everyone can take the same quiz. Each finished version is cached per
(lesson, style, lens) in `net_lesson_variants`, so it is only written once.
Editing a lesson clears its cached versions.

- **Private custom topics.** Versions for a preset lens (the list in
  `lib/network/constants.ts`) are shared with everyone. A version for a
  member's own typed-in topic is saved with `owner_member_id` set and is only
  ever served back to that member.
- **Daily limit.** Every engine request is logged in `net_engine_usage`
  (samples and cached hits included; the plain version is not an engine
  request). Only requests that call the model (`cached = false`) count toward
  a member's limit, over a rolling 24 hours. The limit is
  `NETWORK_ENGINE_DAILY_LIMIT` (default 30); staff are exempt. Over the
  limit the route answers 429 and the member reads the plain lesson with a
  short note. Already-written versions are always served.
- **Review.** Staff see every version at `/learning-network/versions`
  (linked from the Learning Network admin page), with requests in the last
  24 hours and the most rewritten lessons this week. They can read a version,
  block it (members who pick it get the plain lesson, and it is not
  rewritten), or delete it (the next request writes a fresh one). Private
  versions are labelled "Private to one member" without saying who.
