// Invented sample sponsors, for showing how a sponsor takes over a chapter.
// They are flagged is_sample and labeled "Sample sponsor" everywhere members
// could see them. Replace them with real sponsors once a sponsor has agreed
// and sent their own name, logo and colors.

export interface SeedSponsor {
  name: string;
  logo_url: string;
  primary_color: string;
  accent_color: string;
  font: "sans" | "condensed" | "serif" | "rounded";
  business_type: "store" | "restaurant" | "office" | "clinic" | "warehouse" | "school";
  message: string;
}

export const SAMPLE_SPONSORS: SeedSponsor[] = [
  {
    name: "Northstar Market",
    logo_url: "/images/network/sponsors/northstar-market.svg",
    primary_color: "#2E8B57",
    accent_color: "#F2C14E",
    font: "condensed",
    business_type: "store",
    message:
      "Our registers, stockroom and guest Wi-Fi all run on a network like the one in this chapter. We support this course because the people who keep networks running should come from neighborhoods like ours.",
  },
  {
    name: "Ember & Oak Grill",
    logo_url: "/images/network/sponsors/ember-oak-grill.svg",
    primary_color: "#E0603F",
    accent_color: "#F5A524",
    font: "serif",
    business_type: "restaurant",
    message:
      "Every order at Ember & Oak travels from the table to the kitchen over a network. We back this course so more young people from our community see themselves building the tech behind it.",
  },
  {
    name: "Harborview Clinic",
    logo_url: "/images/network/sponsors/harborview-clinic.svg",
    primary_color: "#3BA7C4",
    accent_color: "#7ED3C8",
    font: "sans",
    business_type: "clinic",
    message:
      "Patient charts, check-in and lab orders all depend on a network that never goes down. We're proud to help train the people who keep it that way.",
  },
];

/** Which sample sponsor fills which course's slots in the demo. */
export const SAMPLE_SPONSOR_SLOTS: { courseSlug: string; slot: number; sponsor: string }[] = [
  { courseSlug: "father-forward-project", slot: 1, sponsor: "Northstar Market" },
  { courseSlug: "tech-ready-youth", slot: 1, sponsor: "Ember & Oak Grill" },
];
