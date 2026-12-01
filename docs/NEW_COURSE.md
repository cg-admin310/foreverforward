# Making a new Forever Forward course

How to add a third (or tenth) signature course so it meets the same bar as
The Father Forward Project and Tech Ready Youth: fundable, easy for a partner
to run, and good enough that people finish it.

## 1. Decide before you write

Answer these in a short note and get them agreed first:

- **Who it's for** and the one change it makes in their life.
- **Where it leads:** the program, credential or next course it points to
  (facts only from `lib/data/programs.ts`; pay or job figures only from
  `scripts/network-content/career-facts.ts`, which cites its sources).
- **Chapters:** four to seven, each 30 to 60 minutes self-paced and one
  60 or 90-minute session when led.
- **Objectives:** two to four per chapter, each a "By the end you can…"
  statement with a verb you can check (explain, identify, set up, compare,
  decide, spot, build). Map each to standards in `lib/network/standards.ts`
  only where it honestly fits.
- **Lessons:** reuse the shared library where you can. A new shared lesson
  goes in `lessons.ts` or `lessons-future.ts` and follows the lesson standard
  below.

## 2. Build it

1. Copy `scripts/network-content/_template.ts` to a new file and fill it in.
2. Write tests in the same file or a `tests-<course>.ts` next to it.
3. Add the course to `COURSES` in `scripts/seed-network.ts`.
4. Add it to `scripts/check-content.ts` (call `checkCourse` for it) so the
   checks cover it.
5. Run `npm run check:content` until it passes.
6. On the local test database: `npx tsx scripts/seed-network.ts --sync`, then
   read every step in the player at phone size and desktop size, in 3D and
   Diagram view, as the audience would.
7. Check the public syllabus, the facilitator guide and the worksheets PDF.

## The lesson standard

- A hook first (a moment the reader has lived), no heading, no definitions.
- Three to five sections that teach, one of them a worked example with real
  numbers or a real situation; comparisons as tables.
- `## Try it`: two to four steps on a real phone or computer, under five
  minutes, with what they should see, and a "No device handy?" line.
- `## Remember this`: three to five full-sentence bullets.
- 380 to 650 words, grade 6 to 8, no paragraph over 60 words.
- 4 to 7 key points (the lesson engine must teach every one), a glossary of
  4 to 8 terms, and a 5-question quiz that tests understanding with
  believable wrong answers.

## The course voice

Speak to the learner's real week. Concrete over abstract, short paragraphs,
no clichés, no hype words, never talk down. Every return segment ties the
lesson back to their life and, at most once a chapter, to where it can lead.

## Scenes

A new 3D scene follows `docs/ART_DIRECTION.md`: at least two things to do
inside the 3D view, a Diagram view that does everything by keyboard, words in
the scene's `copy.ts`, and a check in the staff scene gallery in both course
colors and with a sample sponsor. Register it in
`components/network/scenes/index.tsx`, the gallery presets in
`app/(admin)/learning-network/scenes/scene-gallery.tsx`, and its name in
`lib/network/syllabus.ts`.

## Versions

Set `version` and add a `changelog` entry for every change after launch. A
class records the version it started with. Don't change test questions or
rename keys while a funded class is running; finish the class, then publish.
