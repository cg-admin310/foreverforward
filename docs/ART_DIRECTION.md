# Art direction: Forever Forward signature courses

One standard for the 3D scenes, the course pages, the syllabus, the guide and
every PDF. When something new is made, it should look like it was always part
of the set. The staff scene gallery (`/learning-network/scenes`) is where new
work gets checked against this sheet, in both course colors and with a sample
sponsor.

## The idea

**A lit stage in a dark room.** Real objects at real proportions, under soft
studio light, on a floor that fades into darkness. Signals and screens are the
only things that glow. Nothing is a cartoon, nothing is a billboard.

## Color

Forever Forward's brand is **Lamplight** (chosen December 2026): midnight blue
for trust, marigold for welcome. On a stage that means a midnight room lit by
lamplight. The full palette and its contrast checks live in
`lib/brand/directions.ts` (direction `b`).

| Role | Father Forward (stored as `ember`) | Tech Ready Youth (orbit) | Rule |
| --- | --- | --- | --- |
| Stage | `#0F1E45` | `#070D1C` | Every scene, page hero and PDF cover uses its course's stage color |
| Signal (the one glowing color) | `#FFC85C` | `#41E0FF` | Data, beams, the thing you're following. Never decoration |
| Danger / OK | `#FF6B57` / `#7BD88F` | `#FF5C7A` / `#6CF2B0` | Only for state: broken, wrong, fixed, right |
| Sponsor color | sponsor primary | sponsor primary | An accent on that sponsor's chapter: a trim, a sign, a mat edge. Never a whole surface |

Forever Forward's own scene brand is marigold `#F2A93B` with lamplight
`#FFC85C`. Palettes live in `components/network/scenes/theme.ts`. Scenes never
hard-code a color that should follow the course or the sponsor.

## Light and finish

- Key light front-right, cool fill left, a colored rim from behind in the
  course's signal color (`stage-3d.tsx`). Don't add lights in a scene unless
  the light is part of the story (the robot's lamp).
- Glow comes from `glow()` in `kit.tsx` on `toneMapped={false}` materials, and
  only on screens, status lights, signals and selected things.
- Tone mapping is neutral so brand and sponsor colors stay true.
- The finishing pass (soft shadows under objects, glow, vignette, smoothing)
  steps down by itself on weak devices; design so a scene still reads with it
  off.

## Materials

Use the presets in `kit.tsx` (`M.aluminum`, `M.darkMetal`, `M.blackPlastic`,
`M.whitePlastic`, `M.wood`, `M.steel`) before inventing new ones. Surfaces with
a real texture (wood floors, work mats, solar cells, screens) get a small
texture drawn in code; no downloaded images in scenes.

## Scale and detail

- Real proportions. A rack unit is wider than it is tall; a switch has a row of
  ports; a fiber jacket is yellow; ethernet is blue.
- Detail where the eye lands: ports, hinges, feet, status lights, labels on
  screens. Plain where it doesn't.
- Anything the learner taps is at least as big on a phone as a fingertip
  (about 44 px), with an invisible larger hit area if the object is small.

## Interaction

- Every scene has at least two things to do **inside** the 3D view, not only
  in the toolbar.
- Everything tappable answers on hover or focus: a highlight and a label, not
  just a cursor change. Selected things stay lit.
- A drag never counts as a tap.
- Everything you can do in 3D you can do by keyboard in the Diagram view.
- Motion explains something (a packet moving, a part dropping in). With
  reduced motion, show end states.

## Labels and type

- Labels in 3D are DOM pills (`Pill3D`): short, sentence case, never more than
  four words.
- Display type is the course's display face (Big Shoulders for Father Forward,
  the same face for Tech Ready Youth headings); body is Public Sans, the
  site's text face. PDFs still embed Poppins for body text until they move to
  Public Sans.
- Numbers that change (seconds, speeds, percent) use tabular figures.

## Words

Learner-facing words for a scene live in that scene's `copy.ts`, plain and
short, so they can be translated later.

## Pages and PDFs

- The syllabus, guide, certificate and verify page share one look: course
  stage color for the cover band, signal color for one accent line, white
  reading pages, generous margins.
- One idea per page in PDFs; tables over paragraphs for anything a facilitator
  scans in the room.

## The home page neighborhood

The home page opens on one painted block: a hopeful solarpunk South Los
Angeles street in a mostly Black community, drawn in an anime background-art
style (matte, hand-painted, no gloss). Five buildings are the five things we
do, left to right: a bungalow home (Learn), a training center (Train), a
mural-wrapped community data center (Explore), an office on a block of shops
(Tech help) and a pocket park with an outdoor movie screen (Gather).

- Two masters in `art/block/masters/`: day and a night edit of the same
  picture that lines up pixel for pixel (`scripts/block/register.ts` checks).
  Prompts are in `art/block/prompts/`; every generation is logged in
  `docs/brand/art-log.json`.
- `scripts/block/bake.ts` builds five looks (sunrise, day, golden hour, dusk,
  night) and the web sizes under `public/images/block/v1/`. The page picks one
  from the sun's real position over Los Angeles (`lib/block/sun.ts`) with no
  clock or controls; `?block=night` or `?block=19:30` forces a look for
  testing.
- `scripts/block/crops.ts` cuts the close-ups for the "One block, five ways
  in" cards. Pin and focus positions live in `lib/data/block.ts`.
- A new painting goes in a new folder (`v2`), so cached files never change.

## Site photos

Every photo on the public site follows one documentary style. The shared
wording is in `art/photos/prompts/_style.txt` and the whole set (what goes
where, and the scene for each) is `art/photos/set.json`, built by
`scripts/art/photo-set.ts generate | sheet | install`.

- Looks like a documentary photo: eye level, a normal lens, the light that
  is really there. No glowing rim behind anyone, no golden haze, no movie
  grade. A little grain; skin that looks like skin.
- Caught mid-task. People look at what they're doing, not the camera.
- Real rooms in South LA: community centers, classrooms, libraries, garages,
  kitchens, porches, parks, storefronts.
- The people are our community: mostly Black, some Latino, every age and
  body type. Fathers with their kids show up often.
- Equipment that exists and is used correctly. Screens show simple shapes,
  never readable text. No readable signs, logos or brand names, and never a
  real business's name.
- Kids are small in the frame, seen from behind, or hands only.
- Never proof. No graduations, certificates, awards or "after" moments; those
  spots show a place or a moment in progress until a real photo exists.
  Funder-facing pages use places, tools and real photos.
- No studio film posters or other people's artwork.
- The Accountability page says the pictures are AI illustrations. Each real
  photo from an event replaces a generated one.

## Rights and provenance

Read December 1, 2026 from Higgsfield's Terms of Use (last updated October
23, 2026, https://higgsfield.ai/terms):

- We own what we generate, and commercial use (a nonprofit's site and
  marketing included) isn't restricted (section 4.4).
- Disclose that an output is AI-generated where the law requires it, and
  never present it as human-made (5.2, 5.5). The Accountability page says
  the pictures are AI illustrations.
- Don't remove or obscure provenance markings (5.5). Higgsfield's full-size
  results carry a C2PA record; resizing can't keep it (it's bound to the
  original bytes), so every published file instead carries the IPTC tag for
  AI images ("trainedAlgorithmicMedia", or "composite..." for our blends) and
  a credit line, written by `scripts/art/provenance.ts`. Every image script
  adds it; `scripts/art/stamp.ts` tags anything made by hand. The originals
  stay in `art/` (candidates are git-ignored, so keep a backup).
- Higgsfield may train its models on what we generate (4.4); only
  enterprise accounts are excluded. Nothing private goes into a prompt or a
  reference image.
- Pictures of people must not depict real, identifiable people without
  their consent (4.2, 5.1). Our prompts describe made-up people only.

## Sponsor proposals

Private pages at /proposals/<key> ask a company to become a sponsor before it has agreed to anything. They follow every rule above, plus these:

- A prospective sponsor's name and color may appear only in the code-built labs (the printer lab's enclosed printer, with `config.printer`), labeled "Concept", and in the page's own text. Never in a generated photo.
- The name is set in the site's typeface with a bar of their color beside it. No logo files until they say yes and send their brand kit.
- Their color is an accent: a bar, a filament, a light. Text stays white on midnight; a color under 3:1 on midnight uses the "plate" look.
- Generated images for these pages show rooms, tools and hands, and kids only from behind. No printed result, no product of theirs. Each carries the line "Illustrations made with AI."
- Company-specific content lives in the database (sponsor_proposals), never in this repository.
