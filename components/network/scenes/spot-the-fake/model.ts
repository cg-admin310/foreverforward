// "Spot the fake" as data: an inbox of texts, DMs and emails, some real and
// some scams, with the clues that give each one away and the safe move.
//
// Every sender, app, school and company here is invented. Addresses use the
// domains reserved for examples (example.com, example.net, example.org) and
// phone numbers in the 555-01xx range set aside for fiction, so nothing in
// the scene points at a real person or business.

export type Channel = "text" | "dm" | "email";
export type Verdict = "real" | "fake";

export interface MessageLink {
  /** What the message shows you. */
  text: string;
  /** Where it really goes. */
  goesTo: string;
  /** What that tells you. */
  note: string;
}

export interface Message {
  id: string;
  channel: Channel;
  /** The name shown in the inbox. */
  from: string;
  /** The real address, number or handle behind that name. */
  address: string;
  /** What the real address tells you. */
  addressNote: string;
  time: string;
  subject?: string;
  body: string;
  link?: MessageLink;
  /** Phrases in the body meant to rush or scare you. */
  pressure: string[];
  fake: boolean;
  /** One line on why it's real or fake. */
  why: string;
  clues: string[];
  safeMove: string;
  /** Which habit a miss on this one points to, for the summary. */
  lesson: string;
}

/** The invented app the DMs arrive in. */
export const DM_APP = "Pixl";

export const CHANNEL_LABEL: Record<Channel, string> = {
  text: "Text message",
  dm: `DM on ${DM_APP}`,
  email: "Email",
};

export const MESSAGES: Message[] = [
  {
    id: "delivery",
    channel: "text",
    from: "+1 (555) 013-2291",
    address: "+1 (555) 013-2291, not in your contacts",
    addressNote: "A number you don't know and never signed up for. A delivery company won't text a stranger's number asking for money.",
    time: "9:41",
    body: "Parcel notice: your package is on hold because of an unpaid $1.99 delivery fee. Pay within 24 hours or it will be returned to sender.",
    link: {
      text: "parcel-redelivery.example.net/pay",
      goesTo: "http://parcel-redelivery.example.net/pay?id=88213",
      note: "A site built to look official. It asks for your card number to 'pay' the fee.",
    },
    pressure: ["on hold", "within 24 hours", "returned to sender"],
    fake: true,
    why: "A fake delivery fee. The $1.99 is bait; the real target is your card number.",
    clues: [
      "A tiny fee makes paying feel harmless.",
      "A deadline pushes you to act before you think.",
      "The link isn't any delivery company's own site.",
    ],
    safeMove: "Don't tap the link. If you're expecting a package, open the store's or carrier's app yourself and check the tracking there.",
    lesson: "Surprise fees by text are a common trick. Check tracking in the real app instead.",
  },
  {
    id: "gems",
    channel: "dm",
    from: "BlockQuest Rewards",
    address: "@blockquest_rewards_2026, account made 3 days ago",
    addressNote: "A brand-new account, not the game's official one. Anyone can name an account after a game.",
    time: "9:12",
    body: "Congrats, you were picked for 10,000 free Gems and a rare skin. Only 50 left. Log in with your BlockQuest account to claim them now.",
    link: {
      text: "Claim my Gems",
      goesTo: "https://blockquest.gems-claim.example.org/login",
      note: "The real site is gems-claim.example.org. The word blockquest at the front is just decoration.",
    },
    pressure: ["Only 50 left", "claim them now"],
    fake: true,
    why: "Free game currency for nothing. What it really wants is your game login.",
    clues: [
      "Free stuff for nothing is the oldest trick there is.",
      "It asks you to log in through its link. Your account is the prize.",
      "The account sending it is three days old.",
    ],
    safeMove: "Ignore it. Real rewards show up inside the game itself. Never log in through a link someone sends you.",
    lesson: "Free currency or skins in a DM is bait for your login.",
  },
  {
    id: "video",
    channel: "dm",
    from: "Jordan Reyes",
    address: "@jordan.reyes, your friend",
    addressNote: "It really is Jordan's account. That's the trick: someone else got into it and is messaging all of Jordan's friends.",
    time: "8:57",
    body: "omg is this you in this video?? everyone is sharing it",
    link: {
      text: "watch-clip.example.net/v/88213",
      goesTo: "https://watch-clip.example.net/login?next=v88213",
      note: "It opens a login page, not a video. Anyone who signs in to watch hands over their account.",
    },
    pressure: ["is this you", "everyone is sharing it"],
    fake: true,
    why: "A hacked friend's account. The shock is meant to make you tap fast.",
    clues: [
      "Shock and embarrassment make people click without looking.",
      "A video that wants you to log in first is a trap.",
      "It doesn't sound like Jordan, and it's out of nowhere.",
    ],
    safeMove: "Don't open it. Ask Jordan another way, like a text or in person, and let them know their account may be hacked.",
    lesson: "A message from a friend can still be fake. Accounts get taken over.",
  },
  {
    id: "maya",
    channel: "dm",
    from: "Maya Chen",
    address: "@mayachen_, your friend",
    addressNote: "It's Maya's real account. Taken-over accounts are used to fool the owner's friends.",
    time: "8:46",
    body: "hey sorry, I put your number in by mistake when resetting my password. You just got a 6-digit code, can you send it to me real quick? I need it right now",
    pressure: ["real quick", "right now"],
    fake: true,
    why: "Someone in Maya's account wants the code sent to your phone. That code unlocks your account, not hers.",
    clues: [
      "A code that comes to your phone is your key, not anyone else's.",
      "Whoever gets it can reset your password and lock you out.",
      "A real friend never needs your codes.",
    ],
    safeMove: "Never share a code, not even with a friend. Check on Maya another way, like a call.",
    lesson: "Never share a code. Anyone asking for one is trying to get into your account.",
  },
  {
    id: "code",
    channel: "text",
    from: DM_APP,
    address: "Short code 55501, the number that always sends your Pixl codes",
    addressNote: "This is the number your real Pixl codes always come from.",
    time: "8:45",
    body: "Pixl: 482913 is your login code. Don't share it with anyone. We will never ask you for it.",
    pressure: [],
    fake: false,
    why: "The text is real. Someone just tried to get into your Pixl account, which is why 'Maya' wants this code.",
    clues: [
      "Real code texts tell you never to share them.",
      "No link, and it doesn't ask you to do anything.",
      "You didn't ask for it, so someone else is trying to sign in as you.",
    ],
    safeMove: "Keep the code to yourself. Open Pixl yourself, change your password, and turn on two-step verification if it's off.",
    lesson: "Real code texts are worth reading closely. One you didn't ask for means someone is trying your account.",
  },
  {
    id: "job",
    channel: "email",
    from: "Hiring Team",
    address: "offers@quickhire-jobs.example.net",
    addressNote: "A sender you've never heard from, at a site that isn't any place you applied.",
    time: "Yesterday",
    subject: "You're hired: $45 an hour, remote",
    body: "Good news, your profile was selected. No interview needed. Work from home 5 hours a week for $45 an hour. To start, buy a $90 starter kit with a gift card and reply with the card number today to hold your spot.",
    pressure: ["today", "hold your spot"],
    fake: true,
    why: "A fake job. Real jobs pay you; they never ask you to pay to start.",
    clues: [
      "You never applied.",
      "Real employers never ask for gift cards or for money up front.",
      "Big pay for little work, with no interview.",
    ],
    safeMove: "Don't reply or pay. Find jobs through your school counselor or a job site you open yourself.",
    lesson: "A job that asks you to pay, especially in gift cards, is a scam.",
  },
  {
    id: "lookalike",
    channel: "email",
    from: "StreamBox Support",
    address: "security@streambox-account.example.net",
    addressNote: "StreamBox's real address ends in streambox.example.com. This one is a lookalike at a different site.",
    time: "Yesterday",
    subject: "Your account will be deleted in 2 hours",
    body: "We noticed unusual activity. Confirm your password in the next 2 hours or your account and saved shows will be permanently deleted.",
    link: {
      text: "Confirm my account",
      goesTo: "https://streambox.example.com.account-check.example.net/login",
      note: "Read the address right before the first single slash: account-check.example.net. The streambox.example.com part at the front is a disguise.",
    },
    pressure: ["next 2 hours", "permanently deleted"],
    fake: true,
    why: "A lookalike sender with a scary deadline, after your password.",
    clues: [
      "The sender's address is close to StreamBox's but not the same.",
      "Threats and short deadlines are there to rush you.",
      "Real services don't ask you to confirm your password by email.",
    ],
    safeMove: "Don't click. Open the StreamBox app or type streambox.example.com yourself. If something's wrong with your account, you'll see it there.",
    lesson: "Check the sender's real address. Lookalikes change one word or add one.",
  },
  {
    id: "alert",
    channel: "email",
    from: "StreamBox",
    address: "no-reply@streambox.example.com",
    addressNote: "This is StreamBox's real domain, the one you use to sign in.",
    time: "Yesterday",
    subject: "New sign-in to your account",
    body: "We noticed a new sign-in to your StreamBox account on a laptop. If this was you, you don't need to do anything. If it wasn't, open the StreamBox app and change your password.",
    pressure: [],
    fake: false,
    why: "A real sign-in alert. It looks alarming, but it comes from the real address and asks nothing of you.",
    clues: [
      "It comes from streambox.example.com, the real domain.",
      "No link to click, and it doesn't ask for anything.",
      "It tells you to go to the app yourself.",
    ],
    safeMove: "If it wasn't you, open the app yourself and change your password. A different password for every account means one leak can't unlock the rest.",
    lesson: "Real alerts can look scary. They send you to the app yourself and never ask for your password.",
  },
  {
    id: "school",
    channel: "email",
    from: "Lincoln High School",
    address: "office@lincolnhigh.example.org",
    addressNote: "The school's own domain, the same one on its website and your school email.",
    time: "Mon",
    subject: "Weather closure tomorrow",
    body: "Because of the ice storm, school is closed tomorrow. Classes will be online. Check your class page in the school portal for assignments.",
    link: {
      text: "School portal",
      goesTo: "https://portal.lincolnhigh.example.org/classes",
      note: "This goes to the school's own site, the same domain as the sender.",
    },
    pressure: [],
    fake: false,
    why: "A real school notice. Sender and link both belong to the school, and it doesn't ask for anything.",
    clues: [
      "Sender and link are on the school's own domain.",
      "No request for money, passwords or codes.",
      "It matches something you'd expect: bad weather.",
    ],
    safeMove: "This one's fine. Opening the portal from your own bookmark instead of the link is still a good habit.",
    lesson: "Real messages can have links. Check where they go, and when in doubt use your own bookmark.",
  },
  {
    id: "mom",
    channel: "text",
    from: "Mom",
    address: "+1 (555) 010-4417, saved in your contacts",
    addressNote: "The number saved in your contacts, the one she always texts from.",
    time: "Mon",
    body: "Running late. Can you start the rice? Home by 6.",
    pressure: [],
    fake: false,
    why: "A normal text from a saved contact, in her usual style, asking for nothing risky.",
    clues: ["From a number saved in your contacts.", "No link, no money, no code.", "Sounds like her."],
    safeMove: "Nothing to worry about. Start the rice.",
    lesson: "Not everything is a scam. Real messages don't ask for money, codes or logins.",
  },
];

export const FAKE_IDS = MESSAGES.filter((m) => m.fake).map((m) => m.id);
export const LINK_IDS = MESSAGES.filter((m) => m.link).map((m) => m.id);

/** Splits text into plain and pressure parts, for highlighting. */
export function markPressure(text: string, phrases: string[]): { text: string; hot: boolean }[] {
  const lower = text.toLowerCase();
  const spans: [number, number][] = [];
  for (const p of phrases) {
    const i = lower.indexOf(p.toLowerCase());
    if (i >= 0) spans.push([i, i + p.length]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const out: { text: string; hot: boolean }[] = [];
  let at = 0;
  for (const [s, e] of spans) {
    if (s < at) continue;
    if (s > at) out.push({ text: text.slice(at, s), hot: false });
    out.push({ text: text.slice(s, e), hot: true });
    at = e;
  }
  if (at < text.length) out.push({ text: text.slice(at), hot: false });
  return out;
}

export interface Score {
  sorted: number;
  correct: number;
  caught: number;
  missedFakes: Message[];
  flaggedReal: Message[];
}

export function scoreOf(sorted: Record<string, Verdict>): Score {
  let correct = 0;
  let caught = 0;
  const missedFakes: Message[] = [];
  const flaggedReal: Message[] = [];
  for (const m of MESSAGES) {
    const v = sorted[m.id];
    if (!v) continue;
    const right = (v === "fake") === m.fake;
    if (right) correct++;
    if (m.fake && v === "fake") caught++;
    if (m.fake && v === "real") missedFakes.push(m);
    if (!m.fake && v === "fake") flaggedReal.push(m);
  }
  return { sorted: Object.keys(sorted).length, correct, caught, missedFakes, flaggedReal };
}

/** A short read on how the member went about it, for the end of the inbox. */
export function habits(
  sorted: Record<string, Verdict>,
  senderChecked: Record<string, boolean>,
  linkChecked: Record<string, boolean>
): string[] {
  const s = scoreOf(sorted);
  const senders = MESSAGES.filter((m) => senderChecked[m.id]).length;
  const links = LINK_IDS.filter((id) => linkChecked[id]).length;
  const out: string[] = [];
  out.push(
    senders >= MESSAGES.length - 2
      ? `You checked the real sender on ${senders} of ${MESSAGES.length} messages. That one habit catches most fakes.`
      : `You checked the real sender on ${senders} of ${MESSAGES.length} messages. Make it a reflex: a name can say anything, so look at the address behind it.`
  );
  out.push(
    links === LINK_IDS.length
      ? `You previewed every link before deciding. Keep doing that.`
      : `You previewed ${links} of ${LINK_IDS.length} links. Hover or press and hold a link to see where it really goes before you tap.`
  );
  for (const m of s.missedFakes) out.push(m.lesson);
  if (s.flaggedReal.length) {
    out.push(
      `You flagged ${s.flaggedReal.length} real message${s.flaggedReal.length === 1 ? "" : "s"} as fake. Being careful is good. When you're not sure, check by opening the app or site yourself instead of replying.`
    );
  }
  return out;
}

/** Shuffled copy of the message order, for challenge runs. Call from a handler. */
export function shuffled(ids: string[], rand: () => number): string[] {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
