// Trim It: tap to cut or shorten. Any mix of cuts still reads as a sentence.

export interface Bit {
  t: string;
  /** What it turns into. Empty means it's gone. */
  to?: string;
  /** Can't lose this one, and here's why. */
  need?: string;
}
export interface Draft { from: string; limit: number; bits: Bit[] }
const b = (t: string, to = "", need?: string): Bit => ({ t, to, need });
const keep = (t: string, need: string) => b(t, "", need);
export const DRAFTS: Draft[] = [
  { from: "A text to the team", limit: 9, bits: [b("Hey so basically,"), keep("practice", "Now nobody knows what this is about."), b("is going to start", "starts"), keep("at 5 today", "They need to know when."), keep("at the back gym", "They'll go to the wrong gym.")] },
  { from: "A sign on the door", limit: 7, bits: [b("Please be aware that"), keep("this door", "Which door?"), b("is currently in a state of being", "is"), keep("broken.", "They'll keep pulling on it."), b("As an alternative,"), keep("Use the side.", "Tell them what to do instead."), b("Thank you so very much.")] },
  { from: "A game review", limit: 12, bits: [b("In my own personal opinion,"), keep("the story drags", "That's your whole point."), b("a really, really huge amount"), keep("in the middle,", "Where does it drag? That's your proof."), b("due to the fact that", "because"), keep("you replay the same level", "Without the reason, it's only a complaint."), b("over and over and over again")] },
  { from: "A science report", limit: 12, bits: [b("It was observed by our group that"), keep("the plant by the window", "Which plant?"), keep("grew", "What did it do?"), b("a total of"), keep("4 centimeters more", "That's the result. Never cut the number."), b("in terms of its height"), keep("in one week.", "How long it took is part of the result.")] },
  { from: "A message to a teacher", limit: 14, bits: [b("I just wanted to reach out and say that"), keep("I missed Tuesday's quiz", "They can't help if they don't know what you missed."), b("because of the fact that", "because"), keep("I was sick.", "That's the reason. Keep it."), b("If it's not too much of a bother,"), keep("Can I make it up", "This is what you're asking for."), keep("Thursday?", "Offer a day, and it's easy to say yes.")] },
  { from: "A flyer", limit: 11, bits: [b("Attention everyone everywhere!"), keep("Free bike repair", "That's the reason to come."), b("will be taking place", ""), keep("Saturday, 10 to 2,", "They'll miss it."), b("located at", "at"), keep("the park gate.", "Come where?"), b("Do not miss out on this amazing opportunity!")] },
];
export const said = (d: Draft, cut: boolean[]) => {
  const s = d.bits.map((x, i) => (cut[i] ? x.to! : x.t)).filter(Boolean).join(" ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
