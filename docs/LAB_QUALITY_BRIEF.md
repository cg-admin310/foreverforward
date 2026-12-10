# Lab quality brief (December 2026)

Every lab in `components/network/scenes/<lab>/` must meet this bar. It is the
working brief for the lab quality pass; keep it current when the shared stage
changes.

## Who the labs are for

Fathers who are new to tech, and teens 13 to 18. Most are on a phone. Classes
also project labs on a screen. A lab must be worth their time: it teaches one
useful thing, fast, and they leave with something to do.

## The bar

1. **Why it matters, first.** Pass `why` to `SceneFrame`: one line about the
   member's own life (not "learn about X"). Under 15 words.
2. **Every task is a decision, not a button press.** No checklist item may tick
   from random tapping or from pressing buttons in order. If trial and error
   would finish it, make the learner commit to a reason, name a target, or pay
   a cost for wrong tries. Keep each task's `id` unchanged (saved progress uses
   it); you may reword its `label` and `proof`.
3. **A wrong move always says why**, in one plain sentence, on the stage: pass
   it as `notice` with `tone: "wrong"`. Right moves get `tone: "ok"`.
4. **Time budget**: a lab takes 3 to 5 minutes; a challenge, 3. No paragraph
   inside a lab over 40 words. Cut words before adding them.
5. **Something to do tonight.** Pass `takeaway` to `SceneFrame`: one real action
   at home or work, under 20 words.
6. **Fast path.** Pass `proveIt={{ onStart }}`: "I know this. Prove it" jumps
   straight to the lab's hardest check, skipping the guidance. Passing it ticks
   all three items, each with an honest proof line ("You proved it straight
   away: ...").
7. **Never stuck.** Pass `hint={{ onShow }}`: "Show me" points at the next thing
   to do (glow the object, select it, or show the answer's location). The frame
   offers it on its own after 20 seconds without a tap. Pass `prompt`: the next
   action in one short line ("Tap the generator.").
8. **Readable and tappable.** No text under 12px anywhere (3D labels, Diagram
   SVG text after scaling to a 375px-wide phone, panels). Tap targets 44px on
   touch: use `SceneButton` (already 44px on touch) or add
   `[@media(pointer:coarse)]:min-h-11`. Nothing important behind hover: on
   touch, show it always or on tap. The next action is visible without
   scrolling: put the step's buttons in `actions` (stage bottom bar), the guess
   in `predict`, the verdict in `notice`.
9. **Works for everyone.** Every task can be done in the Diagram view with a
   keyboard and a screen reader. Color is never the only signal: pair every
   red/amber/green dot or line with a word, icon or pattern. Respect
   `prefers-reduced-motion`. Runs smoothly on a low-end phone.
10. **Looks great.** 3D models match the best labs (robot, printer, data center,
    orbit): built from shared `kit.tsx` parts and materials where they fit,
    proper detail where the learner looks, consistent label style (`Pill3D`).

## Shared pieces (read these; don't edit them)

- `shared.tsx` → `SceneFrame` props:
  - `why`, `prompt`, `predict`, `notice`, `actions`, `hint`, `takeaway`, `proveIt`, plus the existing `tasks`, `panel`, `toolbar`, `share`.
  - `SceneNotice = { id, tone: "ok" | "wrong" | "info", text }`. Change `id` to show the same text again.
  - The notice shows for 6.5 s (9 s for wrong) and is announced to screen readers.
- `SceneButton`:
  - 44px on touch, with a visible focus ring.
  - `lockedReason` shows why a disabled button can't be pressed yet. Use it instead of `title=`.
- `PredictCard`:
  - A radio group the learner can change until the result shows.
  - `missed` covers a learner who did the thing before guessing: the card gives the answer instead of vanishing. Never hide the card in that case.
- `ProofCard` (shown by the frame): proofs, the takeaway, and the share card.
- `stage-3d.tsx` → `Stage3D`:
  - `animating` (pass `false` when nothing moves on its own: the stage draws on demand).
  - `cameraControls` (Tilt and Reset buttons, on by default).
  - `labels` with `priority` (a "+N more names" chip shows when some don't fit).
- `useStageDragLock()`: call `lock(true)` on pointer-down of a draggable 3D object and `lock(false)` on release, so a finger drag moves the object instead of scrolling the page.
- `Pill3D` defaults to 13px and is never drawn under 12px (13px on phones).
- `challenge.tsx` → `ChallengeHud` takes `onHint` and `hintLabel` (a hint button by the clock, in reach on a phone). The clock pauses while the tab is hidden.
- `kit.tsx`: shared parts and materials (`M`, `Led`, `Screen`, `RackUnit`, `HomeRouter`, `Endpoint`, `Person`, `CableTube`, `Packets`, `WorkMat`, …).

## Rules for this pass

- Work only inside your labs' folders. Don't edit `shared.tsx`, `stage-3d.tsx`,
  `challenge.tsx`, `kit.tsx`, `theme.ts`, `index.tsx` (the scene registry), or
  course content files. If a lab needs a shared change, write it in your report.
- Keep the copy honest and plain (the site's voice: short sentences, no
  jargon without a plain explanation, no exclamation marks, no promises).
- Don't run `tsc`, `eslint`, `next dev`, or any server: the machine has 8 GB
  and other work runs at the same time. Be careful with types; the lead will
  type-check and play every lab.
- Per-frame animation belongs in `useFrame` with refs, not React state set
  every frame.
