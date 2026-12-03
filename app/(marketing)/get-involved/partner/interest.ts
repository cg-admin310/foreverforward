// How a `?interest=` link preselects a choice in the partner form. Kept out of
// the client component so the server page can read it too.

/**
 * `?interest=` values a link can use, e.g. the Future Tech Sessions page links
 * here with `?interest=session`. Values are the form's select option values.
 */
const INTEREST_TO_TYPE: Record<string, string> = {
  session: "host_session",
  class: "instructor_class",
  refer: "refer_people",
  courses: "offer_courses",
};

/** The partnership type to preselect, or "" for none (unknown values too). */
export function partnershipTypeFromInterest(raw: string | string[] | undefined): string {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  return value && Object.hasOwn(INTEREST_TO_TYPE, value) ? INTEREST_TO_TYPE[value] : "";
}
