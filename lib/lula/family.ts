// Parent accounts and the kids attached to them. Shared by the pages, the
// actions and the staff side.
//
// What opens when:
// 1. No account: a free turn each day (free-time.ts) in the worlds, the games, the game maker, our own courses,
//    projects and educators' videos.
// 2. A parent or guardian has an account and confirmed their email: a kid who
//    of any age gets a sign-in, points that follow them and following
//    educators. 13 and up can send in games (if the parent switches that on).
//    Each yes is emailed to the parent, with how to undo it.
// 3. Forever Forward has also talked with that parent once: classes with
//    educators, tutoring, real-life prizes, sending in games under 13, and
//    meeting friends, messages and voice (13 and up, each with a switch that
//    starts off).
//    Sky Deck kids, 3rd to 5th grade, get rooms of their own with other Sky
//    Deck kids. Set phrases only, ever. The two sides never share a room
//    (migration 053).
// Two teens in a room have set phrases. Once both say yes to being friends, and
// both parents' switches are on, they can type and talk.

export const KID_MIN_AGE = 4;
/**
 * Children's privacy law (COPPA) covers kids under this age. A parent's confirmed
 * email and permission opens their account, because what they do stays between
 * them, their grown-ups and us. Anything other people could see waits until
 * we've talked with their parent.
 */
export const TALK_FIRST_UNDER = 13;
export const KID_MAX_AGE = 17;
export const MAX_KIDS = 6;
/** Other grown-ups on one kid's account, besides the parent who made it. */
export const MAX_ADULTS = 5;
/** How long an invite works. */
export const INVITE_DAYS = 14;

export const USERNAME = /^[a-z0-9]{4,20}$/;
export const cleanUsername = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20);

// Kids sign in with a name, not an email. The login system wants an address,
// so theirs ends in .invalid, which can never receive mail.
const KID_DOMAIN = "@kids.lula.invalid";
export const kidEmail = (username: string) => `${username}${KID_DOMAIN}`;
export const isKidEmail = (email: string) => email.endsWith(KID_DOMAIN);
/** What someone typed on the sign-in page, as the address their login uses. */
export const loginEmail = (typed: string) => (typed.includes("@") ? typed.trim().toLowerCase() : kidEmail(cleanUsername(typed)));

export type Switch = "games" | "friends" | "messages" | "voice";
/** Kindergarten to 2nd grade has none of these. Sky Deck has only the rooms one, in its own words. */
export const SWITCHES: { id: Switch; name: string; about: string; talk: boolean }[] = [
  { id: "games", name: "Send in games they build", about: "We play each one first. It goes in the arcade under a made-up player name.", talk: false },
  { id: "friends", name: "Meet friends in rooms", about: "With a code from someone they know. Set phrases only, until they both say yes to being friends.", talk: true },
  { id: "messages", name: "Type to friends", about: "Only to friends who also said yes, and whose parent switched this on too.", talk: true },
  { id: "voice", name: "Talk out loud with friends", about: "Only friends in the same room. The mic starts off. Nothing is recorded.", talk: true },
];

export const DECK_ROOMS = { name: "Play with other Sky Deck kids", about: "In a room, with a code from someone they know. Only 3rd to 5th graders, never the middle or high school side. Set phrases only: no typing and no voice." };

/** Which side somebody may meet people on, going by age and grade. The database checks it again (migration 053). */
export function meetSide(age: number | null, grade: number): "teen" | "deck" | null {
  if (age === null) return null;
  if (grade > 5) return age >= 13 && age < 18 ? "teen" : null;
  return grade >= 3 && age >= 7 && age < 13 ? "deck" : null;
}

/** Why a player can't meet friends yet, or "ok". */
export type Meet = "ok" | "account" | "age" | "young" | "closed" | "off" | "talk";
export const MEET_TEXT: Record<Exclude<Meet, "ok">, string> = {
  account: "To meet friends here, you need an account. A parent or guardian sets it up.",
  age: "Meeting friends is for middle and high schoolers ages 13 to 17.",
  young: "Playing together in Sky Deck is for 3rd to 5th graders ages 7 to 12.",
  closed: "Playing together isn't open in Sky Deck yet. You can still run, fly and race on your own.",
  off: "Meeting friends is switched off for you. Your parent or guardian can switch it on from their account.",
  talk: "Almost there. Forever Forward needs to talk with your parent or guardian once before you can meet friends.",
};
