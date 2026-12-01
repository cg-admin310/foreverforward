# Round three: build status

Working log for the approved round-three plan (courses an org can run, a
funder can back, and a learner wants to finish). The plan itself is in
`/Users/tj/.claude/plans/first-go-over-what-declarative-moore-of-92635b67-bedf-4051-91ce-7f31ac33d8cd.md`.
TJ's instruction on 2026-11-30: build every release through to the end, no
checkpoint pause, apply migrations to the local test database as needed.
The real Supabase is never touched from here (no credentials on this
machine): migrations 019–022 are pasted into its SQL editor by hand.

## Rules that hold for every piece of work

- 8GB Mac: never run `tsc`, `eslint`, `next build` or the seed while the dev
  server is up, and helpers never run them at all.
- Program facts come only from `lib/data/programs.ts`. No invented TJ
  memories (mark `STORY`). Pay figures only from government or CompTIA
  sources, with source and year, as ranges.
- Standards wording: "aligned to", never "approved by". Tech+: "introduces",
  never "prepares you to pass".
- Nothing extra is collected from anyone under 18.
- Lesson titles and every `key` / `seed_key` are stable ids: never rename.
- Scene helpers own their scene folders only; `kit.tsx`, `stage-3d.tsx`,
  `shared.tsx` and `scenes/index.tsx` are edited by one owner at a time.

## Shared names decided up front

- New lessons: `how-software-is-made`, `data-and-databases` (topics
  `software`, `data`). Their scenes: `code-steps`, `data-table`.
- Objective keys: `<chapterKey>.<n>` (for example `connected.2`).
- Standards codes: `<framework>:<code>` with frameworks `techplus`, `cacte`,
  `cluster`, `iste`, `csta`, registered in
  `scripts/network-content/standards.ts`.
- Question keys: `q1`, `q2`, … within a lesson quiz or a course test form.

## Releases

| Release | State |
| --- | --- |
| 1 Trustworthy | Done and verified (facts, reliable saves, error log, scene bugs) |
| 2 Application-ready | Done and verified (courses v2.0, 17 lessons, tests, syllabus, guide, worksheets, standards, grant kit) |
| 3 Flagship look | Done and verified (scene upgrades, two new scenes, brand PDFs, present mode, resume card) |
| 4 Classes and reporting | Done and verified (classes, sessions, attendance, pacing, dashboard, outcomes CSV and PDF, follow-ups, demographics, step feedback) |
| 5 Scale | Done and verified (facilitator course, Start here, flyer and letter, join requests, template, content and scene checks, versions, reminders) |

## Log

- Release 1 finished: tsc, eslint, build, content smoke test pass.
- Foundation: migration 022 extended (objectives, classes, attendance,
  completions with `net_complete_item`, people data, certificates); applied
  twice locally; 232 existing completions backfilled. Standards registry in
  `lib/network/standards.ts`. `loadSyllabus` in `lib/network/syllabus.ts`.
- Lessons: all 17 rewritten or new (hook, worked example, Try it, Remember
  this, glossary, 5-question quizzes). Two new: how-software-is-made,
  data-and-databases. Engine prompt keeps the new shape.
- Markdown: https links and typed callouts (`> [!TIP]`, NOTE, TRY, CAREFUL).
- Tests split per course: `tests-father-forward.ts`, `tests-tech-ready-youth.ts`.
- Facts: `career-facts.ts` (BLS May 2025 medians, LA May 2023, Tech+ format).
- Grant kit: `docs/grants/*`. Art direction: `docs/ART_DIRECTION.md`.
- Release 5 (by me): facilitator course content, `scripts/check-content.ts`
  (`npm run check:content`), course template + `docs/NEW_COURSE.md`,
  join-the-network form + staff review, partner Start here page with flyer
  and parent letter PDFs, weekly reminder route (needs a scheduler and
  `CRON_SECRET`).
- Finished with helpers: both course rewrites; scene upgrades (orbit,
  message journey, printer, robot, speed lab, network map, teach the
  machine, data center, laptop, plug-in bench, next-word, two new scenes,
  machine, globe); learning engine (evidence, test rules, classes in the
  player, survey, present mode, resume card); public syllabus, guide and
  PDFs; classes, attendance and dashboard; outcome reports and people data.
- Checks: content 3,744 passed; scenes 267 passed (one warning:
  spot-the-fake has no copy.ts); smoke `--no-http` 1,789 passed; tsc,
  eslint on network code and `next build` clean.
- Browser pass on localhost: failed save and retry, Diagram fallback, error
  log, outage challenge, every upgraded scene in the gallery, syllabus page
  and PDF, facilitator guide page and all 14 guide and worksheet PDFs, a
  class with session pacing (chapters 2 to 6 locked until their dates),
  class link through sign-in, Start here ticking itself off, flyer and parent
  letter, outcomes page with CSV and PDF, join request through staff
  approval, pre-test not retakeable, present mode.
- Fixed during the browser pass: the 3D printer crashed when printing (the
  first animation frame could step progress below zero); the parent letter's
  heading overlapped its subtitle and the paper consent slip wrapped badly;
  the syllabus PDF's first two figures nearly touched.

## Left for TJ

- Committed on the `learning-network` branch (not merged into main yet).
  Migrations 019 to 022 were applied to the live Forever Forward project on
  2026-12-01 through the dashboard's SQL editor; its Learning Network tables,
  functions, policies and columns match the local test database. The same
  day the host org's content (17 lessons, the three courses, tests, sample
  sponsors, offerings) was copied in as SQL exported from the local database
  after a `--sync`, because the live service-role key isn't on this machine.
  After any content change, run the seed with `--sync` against live (it
  needs the live URL and service-role key) before any funded class starts.
  TJ's staff account has a member record and is
  an admin of the live host org; staff are treated as admin everywhere anyway.
- STORY spots in both courses, and who "qualifies" for the free IT program.
- A credentialed reviewer (CTE teacher or CompTIA instructor) for the
  standards table, before a grant goes out.
- The Fair Chance Act line in Father Forward and the Tech+ "certification"
  versus "certification prep" wording on the website: confirm both.
- Reminders need `CRON_SECRET`, `RESEND_API_KEY` and a weekly scheduler.
- Workforce-board listing (ETPL) and the California approval or exemption
  are filings only Forever Forward can make.
- Counsel review of the youth safety, demographics and agreement pieces.
- `spot-the-fake` still keeps its words in the code (no copy.ts yet).
