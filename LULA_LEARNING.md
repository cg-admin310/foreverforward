# LULA learning and planet rules

Use this checklist for every game, reading activity, lesson, worksheet and alternate renderer. A new activity is ready only after its subject, finish, account save and adult report have been checked.

## Choose what the child practices

| Subject | Key | Examples | Planet |
|---|---|---|---|
| Math | math | Counting, fractions, patterns, money, measurement | Crystals |
| Words | words | Reading, spelling, writing, language | Flowers |
| Science | science | Life science, machines, engineering, networks | Trees |
| Talk | talk | Listening, communicating, working together | Little homes |
| Mind | mind | Focus, planning, feelings, rest | Clouds |

Choose the actual skill, even if the story or picture suggests another subject. Record a second subject only for a separate skill the child demonstrated. Use mode "Second subject" for that credit so the finish count stays one. Keep paid and community arcade games separate with arcadeFinish. Never pay back entry fees or turn a high score into a school grade.

## Connect a finish

1. Give the activity a stable ID, child-friendly title, skill, subject, grade or difficulty where known, and an explicit reward rule. Add its route and real completion component in scripts/lula-routes.json. The "other" list is for pages without a local activity, such as navigation, staff pages and hosted courses.
2. Use the existing completion handler. GameStage receives onDone with an optional check. Sky Deck uses useLevel().win. Full Sync uses SYNC_TASKS and finishSyncTask in both renderers. Books use the book player and finishReading where applicable. Otherwise use award(subject, points, work) from lib/lula/progress.ts. It records a dated attempt, updates the planet and uses the existing capped wallet. Never increment points separately.
3. A real finish is a solved task, finished round, checked submission or explicit report of completed hands-on work. Opening, printing, previewing, seeing the key and clicking a character earn nothing. Avoid a second finish from duplicate callbacks. For first-only rewards call award with zero on real repeats. For daily rewards pass a stable page key shared across devices and renderers. Keep private inputs, names, free text and drawings out of the event.
4. When a real check exists pass right and of, level, mode and any known help. Count first tries where the child must keep trying to advance. Separate help, audio, difficulty and assessment type. Unscored work records practice only. A reading quiz measures comprehension. Do not infer reading speed, mastery or improvement from activity totals.
   Pass `missedOf(questions)` with our own questions they missed on the first try, never an answer they typed. Note words from our books and spelling games with `noteWords`. Say "right" only when they had no help, and never mark a word missed that they hadn't reached. Call `markStart` as they move forward, and with 0 when they finish.
5. Put each worksheet ID in subjects and SHEETS in lib/lula/little/activities.ts. Add the printable artwork, matching answer generator or explicit paper review, and keep CheckWork connected. Use the same page number, grade and version online and on paper. Check blank, incorrect, correct and repeat submissions. Never grade creative work automatically.
6. Use the existing account save and trackRecord. Verify LearningReport on My Page, family Learning and the assigned teacher's student page. Keep the existing permissions. History keeps the latest 600 entries. Sign in before starting for cross-device saves.

## Release checks

Run `npm run check:lula`, `npm run check:games` and TypeScript. The npm build runs the LULA check first. The route and source checks identify missing connections. They cannot judge subject accuracy, validate every child interaction, or replace browser tests.

Use isolated data only. Test a fresh attempt, replay, same-page conflict, two devices, a second learner, an unrelated adult, and the authorized report. Verify real points, retained dates, assistance and first/latest results. Check mobile, keyboard, print and non-3D alternatives where applicable. Record which tests ran and what remains open in the LULA handoff.
