// The three schools in LULA. Each has its own class site, so classmates,
// courses, educators and rooms stay with kids of the same ages.

export type School = "elementary" | "middle" | "high";
export const SCHOOLS: { id: School; name: string; grades: string; org: string }[] = [
  { id: "elementary", name: "Elementary", grades: "Kindergarten to 5th grade", org: "lula-elementary" },
  { id: "middle", name: "Middle school", grades: "6th to 8th grade", org: "lula" },
  { id: "high", name: "High school", grades: "9th to 12th grade", org: "lula-high" },
];
export const schoolInfo = (id: School) => SCHOOLS.find((s) => s.id === id)!;
export const orgOf = (id: School) => schoolInfo(id).org;
export const LULA_ORGS = SCHOOLS.map((s) => s.org);
export const isLulaOrg = (slug: string) => LULA_ORGS.includes(slug);
export const schoolOfOrg = (slug: string) => SCHOOLS.find((s) => s.org === slug)?.id ?? null;

/** Littles and teens each have their own classes, rewards and educators. */
export type Side = "little" | "teen";
export const inSide = (schools: School[], side: Side) => schools.some((s) => (s === "elementary") === (side === "little"));

/** 0 is kindergarten. The database works the school out the same way. */
export const schoolOf = (grade: number): School => (grade <= 5 ? "elementary" : grade <= 8 ? "middle" : "high");
export const gradeName = (g: number) => (g === 0 ? "Kindergarten" : `${g}${g === 1 ? "st" : g === 2 ? "nd" : g === 3 ? "rd" : "th"} grade`);
export const GRADES = Array.from({ length: 13 }, (_, g) => ({ grade: g, name: gradeName(g) }));

/** What a visitor picked, remembered on their own device. */
export const SCHOOL_COOKIE = "lula_school";
export const asSchool = (v: unknown): School | null => SCHOOLS.find((s) => s.id === v)?.id ?? null;

/** What an educator picks when they build a course. */
export const COURSE_GRADES = ["Kindergarten to 2nd", "3rd to 5th", "6th", "7th", "8th", "6th to 8th", "9th to 10th", "11th to 12th", "9th to 12th"] as const;
export const schoolOfCourse = (g: (typeof COURSE_GRADES)[number]): School => (g === "Kindergarten to 2nd" || g === "3rd to 5th" ? "elementary" : /^(6|7|8)th/.test(g) ? "middle" : "high");
