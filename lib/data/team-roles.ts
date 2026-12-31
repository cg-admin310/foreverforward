// The people we're looking for: /work-with-us, its form and Travis read this.
// No pay figures (TJ sets those), and never ask about a record here.

export interface TeamRole {
  id: "lula-educator" | "trainer" | "case-worker";
  name: string;
  short: string;
  line: string;
  youll: string[];
  fit: string[];
  good: string;
  image: string;
  alt: string;
  /** Works with under-18s, so Live Scan comes first. */
  youth: boolean;
}

export const TEAM_ROLES: TeamRole[] = [
  {
    id: "lula-educator",
    name: "LULA Educator",
    short: "Tutor kids",
    line: "Tutor kids from kindergarten to 12th grade, and make lessons they want to come back to.",
    youll: ["Tutor students in the subjects you know best", "Record short lessons in your own style", "See what each student has finished, so you know where to start"],
    fit: ["You know a school subject well", "You can explain one thing three different ways", "Kids feel comfortable asking you questions"],
    good: "Your hours are tracked for you. At the end of the month, take your pay or give it back to the tutoring fund.",
    image: "/images/programs/sfmf-mentor.jpg",
    alt: "",
    youth: true,
  },
  {
    id: "trainer",
    name: "Trainer",
    short: "Teach classes",
    line: "Teach The Father Forward Project, run Proving Ground, and help bring our programs to schools and organizations.",
    youll: ["Lead classes from a ready-made plan", "Run the job simulators and headsets", "Travel to partner sites around Los Angeles"],
    fit: ["You've worked in tech or a trade, or you've taught a room", "You talk like a person, not a manual", "You stay calm when the equipment doesn't"],
    good: "We train you first. Our course for new instructors takes about 50 minutes online, then you practice with us.",
    image: "/images/programs/ff-datacenter.jpg",
    alt: "",
    youth: true,
  },
  {
    id: "case-worker",
    name: "Case worker",
    short: "Help people plan",
    line: "Help adults make a plan and stick with it, including people coming home from jail or prison.",
    youll: ["Meet one on one, by phone, video or in person", "Turn a big goal into a short list of next steps", "Check in, and help clear what's in the way"],
    fit: ["You listen first", "You follow through", "You know LA, or you're good at finding out who does"],
    good: "Travis, our AI helper, looks up case details and drafts your notes and emails. You make every call.",
    image: "/images/programs/ff-orientation.jpg",
    alt: "",
    youth: false,
  },
];

export const TEAM_ROLE_IDS = TEAM_ROLES.map((r) => r.id) as [TeamRole["id"], ...TeamRole["id"][]];
