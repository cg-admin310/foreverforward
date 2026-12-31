// LULA's own off switches. They beat every parent's switch. The rules are in
// the database (migrations 052 and 053), and open.ts reads them.

export type Openable = "messages" | "voice" | "prizes" | "deck";
export type Open = Record<Openable, boolean>;
export const CLOSED: Open = { messages: false, voice: false, prizes: false, deck: false };
export const OPENABLE: { id: Openable; name: string; open: string; closed: string }[] = [
  { id: "messages", name: "Typing between friends", open: "Two teens who are friends can type, when both parents said yes.", closed: "Nobody can type or read messages. Set phrases and reports still work." },
  { id: "voice", name: "Voice between friends", open: "Two friends in the same room can talk, when both parents said yes.", closed: "Nobody can talk out loud." },
  { id: "prizes", name: "Real-life prizes", open: "Kids can ask, when their parent said yes. The parent answers each one.", closed: "Nobody can ask, and parents can't say yes to one that's waiting. Orders they already said yes to can still go out." },
  { id: "deck", name: "Sky Deck rooms", open: "3rd to 5th graders whose parent said yes can meet other Sky Deck kids in a room. Set phrases only, and never with a teen.", closed: "No Sky Deck kid can meet anybody. They can still play on their own." },
];
