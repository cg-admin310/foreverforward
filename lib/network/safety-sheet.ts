// The one-page safety and liability sheet at /network/join-the-network/safety,
// for an organization (or its board, school or insurer) deciding whether to
// run a course. Keep it in step with the sample agreement, the data-sharing
// schedule (lib/network/sample-agreement.ts) and the headset agreement
// (XR_AGREEMENT_POINTS in lib/network/xr.ts).

export interface SafetySection {
  title: string;
  points: string[];
}

export const SAFETY_SHEET: SafetySection[] = [
  {
    title: "Who can teach a class with teens",
    points: [
      "Every facilitator, Forever Forward's or yours, clears a California Live Scan background check before leading or helping in any class with learners under 18.",
      "Every facilitator finishes mandated-reporter training before that class starts. If a minor may be at risk of harm, they report it the same day.",
      "Every facilitator finishes the Learning Network's facilitator course, including the care notes for each chapter.",
    ],
  },
  {
    title: "Ages and parent consent",
    points: [
      "Learners are 13 and up. Nobody under 13 can make an account, so the network never collects data from children under 13.",
      "Teens 13 to 17 can join only in an organization that has teens switched on. A parent or guardian approves by email, or signs a paper slip the organization records, before the teen gets in.",
      "The network never contacts a minor outside the course, and never asks a minor for demographics.",
    ],
  },
  {
    title: "What learners write stays theirs",
    points: [
      "Journal answers are private to the learner. Class leaders, organization admins and other members never see them, and they're never in reports.",
      "Class leaders see progress, test scores and attendance for their own class only.",
      "Funders see totals. Names are shared only if a funder's rules require it and the learner has agreed in writing.",
    ],
  },
  {
    title: "Keeping and deleting data",
    points: [
      "Learner data is kept while the account is active and for 3 years after the learner's last activity, then deleted, unless a grant's record-keeping rules require longer.",
      "A learner, or a parent for a teen, can ask for their data to be deleted at any time.",
      "Accounts are hosted in the United States. Access is limited by role, and staff access is logged. Either side reports a suspected breach to the other within 72 hours.",
      "Schools: if you share student records with us, we work under your district's student-data agreement and its FERPA rules.",
    ],
  },
  {
    title: "Headsets (Proving Ground)",
    points: [
      "Before getting a headset, each learner signs a short agreement: play only in the cleared space, stop and tell the instructor if they feel dizzy or unwell, and hand the headset back at the end of class.",
      "The instructor sets up a clear space and watches the virtual lab from the class page. Only the virtual lab is shared: never the room or the camera, and nothing is recorded.",
      "Headsets belong to the program and stay in class. Damage or a fault is reported to the instructor straight away.",
    ],
  },
  {
    title: "Insurance and responsibility",
    points: [
      "Each organization is responsible for its own site, staff and coverage. We confirm the insurance details for your partnership, in writing, before anything is signed.",
      "The partner agreement sets out what each side provides. Read the sample before you apply.",
    ],
  },
];
