// Points a player can spend. Learning adds them; the arcade, the mall and the
// Reward Center use them. Money can't buy them, and no game pays them back out.
//
// Two counts are kept apart: bucket points only ever go up and make levels,
// and the wallet is what's left to spend.

/** Everybody starts with enough for a few games. */
export const START_POINTS = 100;
/** The most a day can add from games, jobs, our own courses and projects. The database holds the same line. */
export const DAILY_MAX = 500;
/** One play of a game another kid built. */
export const MADE_PRICE = 10;

export interface Wallet {
  /** Earned by playing and learning here. */
  earned: number;
  /** Paid by Forever Forward for what we can see: tutoring, classes, book reports. */
  credits: number;
  spent: number;
  /** Set aside for real rewards. */
  held: number;
}
export const balance = (w: Wallet) => Math.max(0, w.earned + w.credits - w.spent - w.held);

/** What learning pays, in one place, for the pages that explain it. */
export const WAYS: { what: string; points: string; href: string; account?: boolean }[] = [
  { what: "Turn in a book report", points: "150", href: "/lula/reports", account: true },
  { what: "Show up for tutoring", points: "2 a minute, up to 120", href: "/lula/educators", account: true },
  { what: "Finish a class with an educator", points: "250, plus 30 a lesson", href: "/lula/courses", account: true },
  { what: "Finish one of our own courses", points: "100, plus 30 a lesson", href: "/lula/courses" },
  { what: "Do a real-life project", points: "80", href: "/lula/projects" },
  { what: "Do a fix-it job at the Center", points: "90 to 160 the first time", href: "/lula/center?go=valley" },
  { what: "Play a learning game", points: "up to 60", href: "/lula/arcade" },
];
export const CREDIT_NAMES = { session: "Tutoring", lesson: "Class lessons", course: "Finished classes", report: "Book reports" } as const;

/** The day, in the player's own time zone. */
export const today = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
