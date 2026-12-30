// Know Before You Go: things nobody tells you about middle school until you're
// standing in the hallway. In questions, the right answer goes first.

import { DECK } from "./deck";

export type KnowId = "locker" | "schedule" | "email" | "project" | "chat" | "ask";
export interface KnowQ { q: string; options: [string, string, string]; right: string; nudge: string }
export const KNOW: { id: KnowId; name: string; line: string; color: string; done: string }[] = [
  { id: "locker", name: "Open a locker", line: "Three numbers and two directions. It takes practice.", color: "#ffc542", done: "You can open a combination lock" },
  { id: "schedule", name: "Read a schedule", line: "A different teacher and room every hour, and it changes from day to day.", color: "#8fb7ff", done: "You can read a schedule" },
  { id: "email", name: "Email a teacher", line: "How to ask for help so you get it.", color: "#4fd8c4", done: "You can write to a teacher" },
  { id: "project", name: "Plan a big project", line: "It's due in two weeks. What do you do first?", color: "#c5a3ff", done: "You can plan a big project" },
  { id: "chat", name: "Survive the group chat", line: "87 new messages. It's 11 at night.", color: "#ff9d76", done: "You know what to do in a group chat" },
  { id: "ask", name: "Bring your questions", line: "Pick three to ask when you visit.", color: "#b9e86f", done: "You've got your questions ready" },
];
export const knowKey = (id: KnowId) => `sd:know:${id}`;
export const knowHref = (id: KnowId) => `${DECK}/know#${id}`;

/** One class list. A days and B days take turns. */
export const TIMES = ["8:00 to 8:55", "9:00 to 9:55", "10:00 to 10:55", "11:00 to 11:35", "11:40 to 12:35", "12:40 to 1:35"];
export const DAY_A = ["Math, 204", "English, 118", "Science, 210", "Lunch", "PE, gym", "History, 122"];
export const DAY_B = ["Math, 204", "Art, 009", "Science, 210", "Lunch", "Coding, 301", "History, 122"];
export const SCHEDULE_Q: KnowQ[] = [
  { q: "It's a B day, and it's 9:20. Where should you be?", options: ["Room 009, for art", "Room 118, for English", "Room 210, for science"], right: "Yes. 9:20 falls in the second row, and B days have art.", nudge: "Find the row that 9:20 fits inside. Then use the B day side." },
  { q: "Math ends at 8:55. When does your next class start?", options: ["9:00, so you have 5 minutes", "8:55, so you have to run", "9:55, so you have an hour"], right: "Yes. Five minutes is enough to walk there, but not enough to walk there and find your locker and get water.", nudge: "Look at the time at the start of the second row." },
  { q: "Room numbers often start with the floor. Which class is probably on the third floor?", options: ["Coding, 301", "Math, 204", "Art, 009"], right: "Yes. 301 is most likely upstairs from 204. Check a map on your first day, because every school is different.", nudge: "Look at the first digit." },
];
export const EMAIL_Q: (KnowQ & { put: string })[] = [
  { q: "Pick a subject line.", options: ["Question about the volcano lab, 3rd period", "HELP!!!!", "hi"], put: "Subject", right: "Your teacher may have 150 students. Now they know what it's about and which class you're in.", nudge: "If you had 150 students, which one would tell you the most?" },
  { q: "Say hello.", options: ["Hi Ms. Rivera, it's Jordan Lee from your 3rd period class.", "Hey its me", "To whom it may concern:"], put: "Hello", right: "Friendly, and she knows who's writing.", nudge: "Would she know who sent it?" },
  { q: "Ask your question.", options: ["I finished steps 1 to 3, but I don't understand step 4. Could I come by at lunch tomorrow?", "I don't get it.", "This lab makes no sense and it isn't fair."], put: "Question", right: "It says what you tried, where you got stuck and what would help. That's a question somebody can answer.", nudge: "Which one tells her exactly where you got stuck?" },
];
export const PROJECT = ["Read what the teacher wants, twice", "Pick a topic and tell your teacher", "Find three good places to learn about it", "Make a rough version", "Show it to somebody and fix it", "Finish it a day early"];
export const CHAT_Q: KnowQ[] = [
  { q: "Somebody posts an embarrassing picture of a kid in your grade. People are laughing. What helps most?", options: ["Don't pass it on, check on the kid, and tell an adult you trust", "Laugh too, so nobody picks on you", "Post a worse picture of whoever sent it"], right: "Right. Checking on them takes one message, and it's the part they'll remember.", nudge: "Think about the kid in the picture. What would you want?" },
  { q: "It's 11 at night, and your phone won't stop buzzing. What now?", options: ["Mute the chat and read it tomorrow", "Stay up so you don't miss anything", "Tell everybody to be quiet, 20 times"], right: "Right. It'll still be there in the morning, and most of it will be about a sandwich.", nudge: "Which one gets you some sleep?" },
  { q: "A friend messages you: \"send me the code that just came to your phone, it's a prize.\" What do you do?", options: ["Don't send it, and call your friend to ask", "Send it, because it's your friend", "Send half of it"], right: "Right. That code is a key to your account. Somebody may have taken over your friend's account.", nudge: "What could a person do with that code?" },
];
export const QUESTIONS = ["Where do I go if I get lost?", "Who do I talk to if I'm having a bad day?", "Do I get a locker, and can I practice on it?", "Can I use my phone at school?", "Which clubs can I join in 6th grade?", "What do I do if I forget my lunch?", "How do I get extra help?", "What do 6th graders wish they'd known?"];

/** A lock with 40 numbers. Turning right counts down past the arrow. */
export const DIAL = 40;
export const at = (turned: number) => (((-Math.round(turned)) % DIAL) + DIAL) % DIAL;
export interface Turn { dir: 1 | -1; steps: number; end: number }
/** What each step got wrong, or null if the lock opens. Numbers can be off by one, like a real lock. */
export function tryLock(turns: Turn[], [a, b, c]: number[]): string | null {
  const near = (x: number, y: number) => Math.min((x - y + DIAL) % DIAL, (y - x + DIAL) % DIAL) <= 1;
  if (turns.length < 3) return "A lock needs three moves: right, left, right.";
  const [r1, l, r2] = turns.slice(-3);
  if (r1.dir !== 1) return "Start by turning right. Clear it and try again.";
  if (r1.steps < DIAL * 2 - 2) return "Go around at least two full times to the right before you stop on the first number.";
  if (!near(r1.end, a)) return `Your first stop was ${r1.end}. It should be ${a}.`;
  if (!near(l.end, b)) return `Your second stop was ${l.end}. It should be ${b}.`;
  if (l.steps < DIAL - 2) return `Turning left, go past ${a} one time before you stop on ${b}.`;
  if (l.steps > DIAL * 2) return `You went around too many times to the left. Pass ${a} once, then stop on ${b}.`;
  if (!near(r2.end, c)) return `Your last stop was ${r2.end}. It should be ${c}.`;
  if (r2.steps > DIAL) return `Go straight to ${c} on the last turn. No full circle this time.`;
  return null;
}
