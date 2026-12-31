// Meet in the Middle: two people, three things to settle. Ask why, then build a plan.

type Side = readonly [score: 0 | 1 | 2, says: string];
export interface Choice { name: string; a: Side; b: Side }
export interface Deal {
  title: string;
  people: [string, string];
  wants: [string, string];
  /** Ask, and you hear the reason under what they said. */
  why: { ask: string; who: 0 | 1; tells: string }[];
  dials: { name: string; choices: [Choice, Choice, Choice] }[];
}
const c = (name: string, a: Side, b: Side): Choice => ({ name, a, b });
/** Each person needs this much, out of 6, to say yes. */
export const YES = 4;
export const DEALS: Deal[] = [
  {
    title: "Drums or homework",
    people: ["Kai", "Mina"],
    wants: ["I'm playing drums at 7. That's my time.", "No drums tonight. I have a test."],
    why: [
      { ask: "Why 7, Kai?", who: 0, tells: "My show is Friday. I need an hour. I only said 7 because that's when I always play." },
      { ask: "What makes it hard, Mina?", who: 1, tells: "The booming, mostly. I study from 6 to 8. After that I don't care." },
      { ask: "Do you like the living room, Kai?", who: 0, tells: "Not really. It's just where the drums ended up." },
    ],
    dials: [
      { name: "When", choices: [c("4 to 5", [2, "4 works. I'm home by then."], [2, "I'm not studying yet. Fine by me."]), c("7 to 8", [2, "That's my usual time."], [0, "That's right in the middle of my studying."]), c("9 to 10", [0, "Nobody lets me drum at 9."], [1, "I'm done, but I'm trying to sleep."])] },
      { name: "Where", choices: [c("Living room", [1, "It's okay in there."], [0, "That's the other side of my wall."]), c("Garage", [1, "It's cold, but it works."], [2, "I'd barely hear it."]), c("Not at all", [0, "My show is Friday!"], [2, "Quiet. Thank you."])] },
      { name: "How loud", choices: [c("Full kit", [2, "That's how it'll be at the show."], [1, "I'll still feel the bass a little."]), c("Practice pads", [1, "Good for my hands, at least."], [2, "I can study through that."]), c("Air drums", [0, "Come on. Be serious."], [2, "Perfect. For me."])] },
    ],
  },
  {
    title: "One controller",
    people: ["Dre", "Luz"],
    wants: ["I'm in the middle of a level. Wait.", "You've had it all day. It's my turn."],
    why: [
      { ask: "What happens if you stop, Dre?", who: 0, tells: "I lose everything since the last save. The next save is about ten minutes away." },
      { ask: "What did you want to play, Luz?", who: 1, tells: "Anything. I just want a real turn, and not five minutes before bed." },
      { ask: "Has this happened before?", who: 1, tells: "Every weekend. Nobody ever says how long a turn is." },
    ],
    dials: [
      { name: "Switch", choices: [c("Right now", [0, "I'd lose the whole level."], [2, "Finally."]), c("At the next save", [2, "Ten minutes. I can do that."], [2, "Okay, if it's really ten."]), c("When Dre's done", [2, "Sounds good to me."], [0, "That's never."])] },
      { name: "Luz's turn", choices: [c("10 minutes", [2, "That's quick."], [0, "You had three hours!"]), c("An hour", [1, "That's long, but it's fair."], [2, "That's a real turn."]), c("The rest of the day", [0, "The whole day?"], [2, "I'll take it."])] },
      { name: "Next time", choices: [c("Figure it out then", [1, "Sure, whatever."], [0, "So we fight again Saturday."]), c("Set a timer", [1, "As long as I can reach a save."], [2, "Then nobody has to argue."]), c("Trade who goes first", [1, "Fair. This week was mine."], [2, "So Saturday starts with me."])] },
    ],
  },
  {
    title: "The group project",
    people: ["Tasha", "Omar"],
    wants: ["I'm doing the slides by myself. I want a good grade.", "You won't let me do anything."],
    why: [
      { ask: "What are you worried about, Tasha?", who: 0, tells: "Last time somebody turned their part in at midnight. I don't care who makes the slides if I can see them early." },
      { ask: "What would you like to do, Omar?", who: 1, tells: "I draw. I'd do every picture. I just don't want to read off a card somebody else wrote." },
      { ask: "How do you feel about talking up front?", who: 0, tells: "I hate it. I'd rather split it than do it alone." },
    ],
    dials: [
      { name: "The slides", choices: [c("Tasha makes them all", [2, "Then I know they're done."], [0, "So I do nothing."]), c("Tasha writes, Omar draws", [1, "Okay. If I see the drawings first."], [2, "That's what I'm good at."]), c("Omar makes them all", [0, "I'd worry all week."], [1, "That's a lot, but okay."])] },
      { name: "Due to each other", choices: [c("The night before", [0, "That's what went wrong last time."], [2, "Plenty of time."]), c("Two days before", [2, "Then we can fix things."], [1, "I'll have to start tonight, but okay."]), c("Sketches tomorrow", [2, "Early is good. Rough is fine."], [1, "Just sketches? I can do that."])] },
      { name: "Who talks", choices: [c("Tasha", [0, "Please don't make me."], [1, "Then nobody hears from me."]), c("Omar reads Tasha's cards", [1, "At least it's my words."], [0, "I said I don't want to do that."]), c("Half and half", [1, "Half is better than all of it."], [2, "I get to say my part my way."])] },
    ],
  },
];
export const total = (d: Deal, pick: number[], who: 0 | 1) => d.dials.reduce((n, x, i) => n + (who ? x.choices[pick[i]].b : x.choices[pick[i]].a)[0], 0);
/** What each person brings up: the part they like least, or the best part if they're in. */
export function reply(d: Deal, pick: number[], who: 0 | 1): { yes: boolean; says: string } {
  const sides = d.dials.map((x, i) => (who ? x.choices[pick[i]].b : x.choices[pick[i]].a));
  const yes = total(d, pick, who) >= YES && sides.every(([n]) => n > 0);
  const [, says] = [...sides].sort((x, y) => (yes ? y[0] - x[0] : x[0] - y[0]))[0];
  return { yes, says };
}
