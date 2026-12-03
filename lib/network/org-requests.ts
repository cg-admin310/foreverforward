// Shapes and copy for organizations asking to join the network. Kept out of
// the server action file, which may only export async functions.

export interface OrgRequestInput {
  orgName: string;
  contactName: string;
  contactEmail: string;
  about?: string;
  audience?: string;
  expectedLearners?: number;
  agreed: boolean;
  /** A hidden field people never see; only bots fill it in. */
  website?: string;
}

/** The partner terms in plain words, shown before someone asks to join. */
export const PARTNER_TERMS: { title: string; body: string }[] = [
  {
    title: "Learners never pay",
    body: "Your learners never pay for Forever Forward's courses, and you may not charge them. For your organization, we send a quote, whether your staff lead the class or one of our instructors does, and a sponsor can cover it.",
  },
  {
    title: "You run the room",
    body: "You name a lead contact. When your own staff lead the class, at least one of them takes the short facilitator course first. You provide the space and devices, or device access.",
  },
  {
    title: "Teens need extra care",
    body: "To serve 13 to 17-year-olds you turn on teen membership, every teen needs a parent or guardian's OK, and you follow your own safeguarding policy.",
  },
  {
    title: "Learners own their accounts",
    body: "You see your learners' progress, scores and attendance. Nobody but the learner sees their private journal. Demographics, if you collect them, are only ever shown as totals.",
  },
  {
    title: "The content stays as it is",
    body: "You can't copy, edit or resell the courses. You can print the guide and worksheets for your classes and say you offer them in partnership with Forever Forward.",
  },
  {
    title: "Grants",
    body: "Either of us can name the other in a grant application with written OK, and you can use the network's reports as evidence.",
  },
];
