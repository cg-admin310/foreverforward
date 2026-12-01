// Shape of a partner organization's starter content. The seed creates the org
// and then writes every lesson and course through the same save functions a
// partner admin's builder uses (lib/network/course-write.ts), so these follow
// exactly the rules partners do: standard courses, their own lessons plus
// lessons Forever Forward shares, and at most four sponsor pages per course.

import type { SeedQuestion } from "../lessons";

export interface PartnerLesson {
  key: string;
  title: string;
  /** One of LESSON_TOPICS in lib/network/constants.ts. */
  topic: "money" | "school" | "wellness" | "life" | "ai" | "security" | "emerging" | "general";
  summary: string;
  est_minutes: number;
  body: string;
  key_points: string[];
  questions: SeedQuestion[];
}

export type PartnerItem =
  | { kind: "segment"; title: string; body: string }
  /** `lesson` is a key from this partner's lessons, or a Forever Forward shared lesson key. */
  | { kind: "lesson"; lesson: string }
  /** A sample sponsor page, by the key of one of this partner's sample sponsors. */
  | { kind: "sponsor"; sponsor: string };

export interface PartnerCourse {
  slug: string;
  title: string;
  summary: string;
  audience: string;
  est_minutes: number;
  pass_threshold: number;
  items: PartnerItem[];
  pretest?: SeedQuestion[];
  final?: SeedQuestion[];
  offering: { delivery: "self_paced" | "instructor_led"; schedule_note?: string };
}

export interface PartnerSponsor {
  key: string;
  name: string;
  primary_color: string;
  accent_color: string;
  font: "sans" | "condensed" | "serif" | "rounded";
  message: string;
}

export interface PartnerOrg {
  slug: string;
  name: string;
  tagline: string;
  about: string;
  primary_color: string;
  accent_color: string;
  website_url: string;
  /** Minimum member age; youth orgs set 13 for now. */
  audience_note: string;
  lessons: PartnerLesson[];
  courses: PartnerCourse[];
  sponsors: PartnerSponsor[];
  /** Forever Forward courses this org offers its members, by slug. */
  offersSignature: { slug: string; delivery: "self_paced" | "instructor_led"; schedule_note?: string; show_leaderboard?: boolean }[];
}
