// Link-preview images (1200 x 630, the size Facebook, LinkedIn, iMessage and X
// expect), cut from each page's own picture so a shared link looks like the
// page. Written to public/images/share/<name>.jpg with the AI tag.
//
//   npx tsx scripts/art/share-images.ts

import sharp from "sharp";
import { mkdirSync } from "fs";
import { aiXmp } from "./provenance";
import { UMBRELLAS } from "../../lib/data/umbrellas";
import { PROGRAM_DETAILS } from "../../lib/data/programs";

const OUT = "public/images/share";

/** name -> source image under public/ (and an optional focus: "attention" or a gravity). */
export const SHARE_SOURCES: Record<string, string> = {
  about: "/images/community/about-hero.jpg",
  "our-work": "/images/programs/ff-event-networking.jpg",
  "for-funders": "/images/programs/try-facility.jpg",
  programs: "/images/future/pillar-future-tech.jpg",
  events: "/images/motm/motm-hero.jpg",
  "movies-on-the-menu": "/images/motm/night-under-stars.jpg",
  "off-the-clock": "/images/events/otc-hero.jpg",
  "family-takeovers": "/images/events/ft-hero.jpg",
  donate: "/images/community/home-hero.jpg",
  volunteer: "/images/community/future-tech-sessions.jpg",
  partner: "/images/community/tech-for-orgs.jpg",
  enroll: "/images/community/career-forward.jpg",
  contact: "/images/community/about-hero.jpg",
  network: "/images/future/program-it-pathway.jpg",
  "course-tech-ready-youth": "/images/programs/try-robotics.jpg",
  "course-father-forward-project": "/images/community/home-hero.jpg",
  "tech-for-organizations": "/images/community/tech-for-orgs.jpg",
  marigold: "/images/programs/marigold-hero.jpg",
  commonground: "/images/programs/commonground-hero.jpg",
};

// Every program page's own hero, as program-<slug>.jpg.
const PROGRAM_SHARES: Record<string, string> = Object.fromEntries(
  [...Object.values(UMBRELLAS), ...Object.values(PROGRAM_DETAILS)].map((p) => [`program-${p.slug}`, p.heroImage]),
);

async function main() {
  mkdirSync(OUT, { recursive: true });
  for (const [name, src] of Object.entries({ ...SHARE_SOURCES, ...PROGRAM_SHARES })) {
    const info = await sharp(`public${src}`)
      .resize(1200, 630, { fit: "cover", position: "attention" })
      .jpeg({ quality: 84, mozjpeg: true })
      .withXmp(aiXmp())
      .toFile(`${OUT}/${name}.jpg`);
    console.log(`${name}: ${(info.size / 1024).toFixed(0)} KB`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
