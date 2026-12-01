# Keeping the site right

How to make the everyday changes to 4everforward.net, and the rules that keep
it honest. For the art and photo style, see `docs/ART_DIRECTION.md`. For the
Learning Network, see `docs/LEARNING_NETWORK.md`.

## The rules

- **Only confirmed facts.** No invented quotes, numbers, partners, dates or
  results. If it isn't confirmed, it doesn't go on the live site, not even
  marked "TBD".
- **OpenWorks.** Never say or imply Forever Forward is an OpenAI OpenWorks
  Partner, and don't use OpenAI's name or logo, until it's accepted.
- **Pictures.** Most pictures are AI illustrations, and the Accountability
  page says so. They never stand in for proof (no generated graduations,
  certificates or "after" moments). Funder-facing pages (For funders,
  Accountability, Our work) use places, tools and real photos.
- **Kids** in pictures are small, from behind, or hands only, unless it's a
  real photo with a parent's written OK.
- **Firearms content** (The Security Path, Off the Clock range days) stays off
  the home page, the main menu and funder-facing pages.
- **Brand colors.** Lamplight only. Marigold is never text on a light
  background. `npx tsx scripts/brand/rebrand-lamplight.ts --check` before
  pushing.

## Add an event

1. Sign in, then go to **/events-admin** and choose **New event**.
2. Fill in the title, date and time, place (or "online"), whether it's free,
   and a short description. Add an image if you have a real photo.
3. Publish it.

It shows on /events right away, and within 30 minutes in the "Next up" strip
on the home page and the Gather panel of the neighborhood ("Next up: …").

For Movies on the Menu: showing a film to the public, even free, needs a
public performance license (from the studio's licensing agent, such as Swank
or MPLC). Name the movie on the site only once it's licensed, and don't use
studio posters or stills; the site uses our own photos.

## Swap in a real photo

Real photos always beat generated ones.

1. Find the spot in `art/photos/set.json` (each entry's `out` is the file the
   page uses, like `/images/programs/try-robotics.jpg`).
2. Save the real photo over that file in `public/`, at the same size or
   larger, as a JPEG.
3. In `set.json`, add `"real": true` to that entry so the photo scripts never
   overwrite it.
4. Update the picture's `alt` text where the page uses it, to describe the
   real photo.
5. Make sure you have the OK of anyone recognizable in it (a parent's OK for
   kids).

## Add a partner story (Our work)

In `lib/data/work.ts`, add an entry with: the organization, where it is, who
it serves, the problem, what we did, what changed, and a status (live, in
progress, starting, in development). Set `published: true` only when the
organization has agreed to be named and the facts are confirmed. No numbers
unless they're real; no quotes unless the person agreed to be quoted.

## Change a program's details

Program pages read from `lib/data/programs.ts` (the detail pages) and
`lib/data/umbrellas.ts` (the groups on /programs). Dates, hours, who qualifies
and costs live there. The home page's five places read from
`lib/data/block.ts`, and the Explore and Tech help items from
`lib/data/block-items.ts`.

## The neighborhood picture

The painted block, its five times of day, the street life and the items are
described in `docs/ART_DIRECTION.md`. After changing anything in it, run:

```
npm run check:block
```

It checks the sun times, that every position is inside the painting, that
every file exists and is tagged as AI-made, and the page weight.

## Before pushing

This Mac has 8 GB of memory: stop the dev server first, then:

```
npx tsc --noEmit -p .
npx eslint <the folders you changed>
STRIPE_SECRET_KEY=placeholder-not-a-key npx next build
```

Pushing to `main` deploys to 4everforward.net through Vercel. Check the
changed pages on the live site afterward.

## Images and AI

- Generate with `scripts/art/generate.ts` (every run is logged in
  `docs/brand/art-log.json`); build the photo set with
  `scripts/art/photo-set.ts generate | sheet | install`.
- Every published AI image carries the "made by AI" tag
  (`scripts/art/provenance.ts`); tag a hand-made one with
  `npx tsx scripts/art/stamp.ts <file>`.
- Never put private details in a prompt or a reference image: Higgsfield may
  train on what we generate.
