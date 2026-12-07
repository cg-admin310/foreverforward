// Whether people can make their own login (the portal sign-up form and an
// organization's join page). While closed, staff, org admins and instructors
// still add people, and those people get an invite or a password from them.

export const SELF_SIGNUP_OPEN = false;

export const SIGNUP_CLOSED_MESSAGE =
  "New accounts are by invitation right now. Get on the list for the next class, or ask your instructor to add you.";

/**
 * Where "start" buttons go: the join page while sign-up is open, otherwise
 * the "Get on the list" page for the org's next class (optionally one course).
 */
export function startPath(orgSlug: string, offeringId?: string): string {
  const base = `/network/${orgSlug}`;
  if (SELF_SIGNUP_OPEN) return `${base}/join`;
  return offeringId ? `${base}/next-class?course=${encodeURIComponent(offeringId)}` : `${base}/next-class`;
}

/** The label for those buttons. */
export const START_LABEL = SELF_SIGNUP_OPEN ? "Start free" : "Get on the list";
