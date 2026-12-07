// "Spot the fake" as data: an inbox of texts, app messages and emails, some
// real and some scams, with the clues that give each one away and the safe
// move. There are two inboxes: one written for teens and one for adults.
//
// Every sender, app, bank, school and company here is invented. Addresses end
// in ".example", an ending reserved for examples that can never be a real
// site. That also lets a real address and its lookalike differ in the part
// that counts (streambox.example against login-verify.example), the way they
// do in real life. Phone numbers use the 555 area code, which isn't in use.
// Nothing in the scene points at a real person or business.

export type Channel = "text" | "dm" | "email";
export type Verdict = "real" | "fake";
export type Audience = "adult" | "teen";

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
  /** Where it arrived, when the channel's usual label doesn't fit (a payment app, say). */
  via?: string;
  /** The name shown in the inbox. */
  from: string;
  /** The real address, number or handle behind that name. */
  address: string;
  /** What the real address tells you. Never proof on its own: numbers and From lines can be forged. */
  addressNote: string;
  time: string;
  subject?: string;
  body: string;
  link?: MessageLink;
  /**
   * Phrases in the body that push you to act fast. A clue, not an answer key:
   * some real messages have them and some fakes have none.
   */
  pressure: string[];
  /** Shown once sorted, on the messages where urgency points the wrong way. */
  pressureNote?: string;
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
/** The invented payment app in the adult inbox. */
export const PAY_APP = "PennyPass";

export const CHANNEL_LABEL: Record<Channel, string> = {
  text: "Text message",
  dm: `DM on ${DM_APP}`,
  email: "Email",
};

/** Where a message arrived, in words. */
export function channelLabel(m: Message): string {
  return m.via ?? CHANNEL_LABEL[m.channel];
}

/* ----------------------------------------------------------------------------
 * The teen inbox
 * ------------------------------------------------------------------------- */

export const TEEN_MESSAGES: Message[] = [
  {
    id: "delivery",
    channel: "text",
    from: "+1 (555) 013-2291",
    address: "+1 (555) 013-2291, not in your contacts",
    addressNote: "A number you don't know and never signed up for. A delivery company won't text a stranger's number asking for money.",
    time: "9:41",
    body: "Parcel notice: your package is on hold because of an unpaid $1.99 delivery fee. Pay within 24 hours or it will be returned to sender.",
    link: {
      text: "parcel-redelivery.example/pay",
      goesTo: "http://parcel-redelivery.example/pay?id=88213",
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
      goesTo: "https://blockquest.gems-claim.example/login",
      note: "Read the part right before the first single slash: gems-claim.example. That's the real site. The word blockquest at the front is just decoration.",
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
      text: "watch-clip.example/v/88213",
      goesTo: "https://watch-clip.example/login?next=v88213",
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
    body: "hey, sorry to bug you. I put your number in by mistake when I was resetting my password, so my 6-digit code went to your phone. can you send it to me when you get a sec? thank you",
    pressure: [],
    pressureNote: "No rush and no threat here, and it's still fake. Some scams are calm and friendly. What gives this one away is what it asks for.",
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
    address: "Short code 55501, the number your Pixl codes usually come from",
    addressNote: "It comes from the usual number, but numbers can be faked. What makes it safe is that it has no link and asks you for nothing.",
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
    address: "offers@quickhire-jobs.example",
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
    address: "security@streambox-account-check.example",
    addressNote: "StreamBox's real address ends in @streambox.example. This one ends in @streambox-account-check.example: a different site with a similar name.",
    time: "Yesterday",
    subject: "Your account will be deleted in 2 hours",
    body: "We noticed unusual activity. Confirm your password in the next 2 hours or your account and saved shows will be permanently deleted.",
    link: {
      text: "Confirm my account",
      goesTo: "https://streambox.example.login-verify.example/login",
      note: "Read the part right before the first single slash: login-verify.example. That's the real site. The streambox.example at the front is a disguise.",
    },
    pressure: ["next 2 hours", "permanently deleted"],
    fake: true,
    why: "A lookalike sender with a scary deadline, after your password.",
    clues: [
      "The sender's address is close to StreamBox's but not the same.",
      "Threats and short deadlines are there to rush you.",
      "Real services don't ask you to confirm your password by email.",
    ],
    safeMove: "Don't click. Open the StreamBox app or type streambox.example yourself. If something's wrong with your account, you'll see it there.",
    lesson: "Check the sender's real address. Lookalikes change one word or add one.",
  },
  {
    id: "alert",
    channel: "email",
    from: "StreamBox",
    address: "no-reply@streambox.example",
    addressNote: "This matches StreamBox's real address, but a From address can be forged, so it isn't proof. What makes it safe is that it has no link and asks you for nothing.",
    time: "Yesterday",
    subject: "New sign-in to your account",
    body: "We noticed a new sign-in to your StreamBox account on a laptop. If this was you, you don't need to do anything. If it wasn't, open the StreamBox app and change your password right away.",
    pressure: ["right away"],
    pressureNote: "This one does push you to act, and it's real. Real alerts can be urgent. The difference is where it sends you: to the app, on your own.",
    fake: false,
    why: "A real sign-in alert. It looks alarming, but it has no link, asks for nothing, and sends you to the app yourself.",
    clues: [
      "No link to click, and it doesn't ask for anything.",
      "It tells you to go to the app yourself.",
      "The address matches StreamBox's real one. That's a good sign, but addresses can be forged, so it isn't proof.",
    ],
    safeMove: "If it wasn't you, open the app yourself and change your password. A different password for every account means one leak can't unlock the rest.",
    lesson: "Real alerts can look scary and sound urgent. They send you to the app yourself and never ask for your password.",
  },
  {
    id: "school",
    channel: "email",
    from: "Lincoln High School",
    address: "office@lincolnhigh.example",
    addressNote: "This matches the school's address, the same one on its website. A From address can be forged, so check where the link goes too.",
    time: "Mon",
    subject: "Weather closure tomorrow",
    body: "Because of the ice storm, school is closed tomorrow. Classes will be online. Log in by 9:00 a.m. to be marked present. Your assignments are on your class page in the school portal.",
    link: {
      text: "School portal",
      goesTo: "https://portal.lincolnhigh.example/classes",
      note: "Read the part right before the first single slash: lincolnhigh.example, the school's own site. The word portal at the front is just a section of it.",
    },
    pressure: ["by 9:00 a.m."],
    pressureNote: "It has a deadline, and it's real. A time limit alone doesn't make a message fake. Look at where the link goes and what it asks you for.",
    fake: false,
    why: "A real school notice. The link goes to the school's own site, and it doesn't ask for money, passwords or codes.",
    clues: [
      "The link goes to the school's own site.",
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
    addressNote: "The number saved in your contacts. That's a good sign, not proof, because numbers can be faked. What makes it safe is what it asks for: nothing risky.",
    time: "Mon",
    body: "Running late. Can you start the rice? Home by 6.",
    pressure: [],
    fake: false,
    why: "A normal text in her usual style. No link, and nothing about money, codes or passwords.",
    clues: [
      "No link, no money, no code.",
      "Sounds like her.",
      "If a text from 'Mom' ever asked for money or a code, you'd call her first.",
    ],
    safeMove: "Nothing to worry about. Start the rice.",
    lesson: "Not everything is a scam. Real messages don't ask for money, codes or logins.",
  },
];

/* ----------------------------------------------------------------------------
 * The adult inbox
 * ------------------------------------------------------------------------- */

export const ADULT_MESSAGES: Message[] = [
  {
    id: "overdraft",
    channel: "text",
    from: "+1 (555) 014-7730",
    address: "+1 (555) 014-7730, not in your contacts",
    addressNote: "Not a number your bank has texted you from before. That's a reason to slow down, but numbers can be faked, so check the link and what it asks for too.",
    time: "9:41",
    body: "Wrenfield Bank: your checking account is overdrawn. Avoid a $35 fee. Confirm your card by 5 p.m. today:",
    link: {
      text: "wrenfieldbank.example.card-confirm.example/alert",
      goesTo: "https://wrenfieldbank.example.card-confirm.example/alert?id=88213",
      note: "Read the part right before the first single slash: card-confirm.example. That's the real site. The wrenfieldbank.example at the front is a disguise.",
    },
    pressure: ["overdrawn", "Avoid a $35 fee", "by 5 p.m. today"],
    fake: true,
    why: "A fake overdraft alert. It lands hardest when money really is tight, and what it wants is your card number.",
    clues: [
      "A bank doesn't ask you to confirm your card through a link in a text.",
      "The link's real site is card-confirm.example, not the bank's.",
      "A fee and a deadline push you to act before you check.",
    ],
    safeMove: "Don't tap the link. Open your bank's app yourself, or call the number on the back of your card, and check your balance there.",
    lesson: "A bank alert that sends you to a link to confirm your card is fake. Check your balance in the bank's own app.",
  },
  {
    id: "pickup",
    channel: "email",
    from: "Eastside Elementary",
    address: "office@eastside-elementary.example",
    addressNote: "This matches the address on the school's newsletters. A From address can be forged, so it isn't proof. Check where the link goes and what the message asks for.",
    time: "9:20",
    subject: "Early pickup today at 1:30 p.m.",
    body: "Because of a water main repair, school lets out early today at 1:30 p.m. Buses will run on the early schedule. Please pick up car riders by 1:45 p.m. After-school care is open as usual. Questions? Call the front office.",
    link: {
      text: "School calendar",
      goesTo: "https://eastside-elementary.example/calendar",
      note: "It goes to eastside-elementary.example, the school's own site. The page is a calendar and doesn't ask you to sign in.",
    },
    pressure: ["early today at 1:30 p.m.", "by 1:45 p.m."],
    pressureNote: "It has a deadline, and it's real. A time limit alone doesn't make a message fake. Look at what it asks you for.",
    fake: false,
    why: "A real school notice. It has a deadline because pickup really did change, and it asks for nothing but showing up.",
    clues: [
      "It asks for no money, password or code.",
      "The link goes to the school's own site, and you don't need it to act.",
      "You can check it with one call to the front office.",
    ],
    safeMove: "Plan the pickup. If a school notice ever seems off, call the front office on the number you already have.",
    lesson: "Real messages can be urgent. A deadline alone doesn't make one fake. Look at what it asks you for.",
  },
  {
    id: "refund",
    channel: "dm",
    via: `Message on ${PAY_APP}`,
    from: "Tasha R.",
    address: `@tasha-r-2291 on ${PAY_APP}, joined this week, no one you know`,
    addressNote: "A stranger with a brand-new account. Honest mistakes do happen, but this isn't yours to fix.",
    time: "9:02",
    body: "Hi, so sorry to bother you. I sent $200 to the wrong person by mistake and I think it went to you. Could you send it back when you get a minute? Thank you so much, I really appreciate it.",
    pressure: [],
    pressureNote: "No rush and no threat here, and it's still fake. Some scams are calm and polite. What gives this one away is what it asks for: your money.",
    fake: true,
    why: "A common payment-app scam. The $200 came from a stolen card. When the app pulls it back, whatever you sent is your own money, and it's gone.",
    clues: [
      "Money from a stranger isn't yours to send back. The app can reverse a real mistake itself.",
      "Sending money in a payment app is like handing over cash. You usually can't get it back.",
      "It's calm and polite. Not every scam shouts.",
    ],
    safeMove: `Don't send anything. Report the payment inside ${PAY_APP} and let its support team reverse it. Leave the money alone until they do.`,
    lesson: "Never send money back to a stranger yourself. Report it in the app and let the app reverse it.",
  },
  {
    id: "cousin",
    channel: "dm",
    from: "Marcus Bell",
    address: "@marcus.bell, your cousin",
    addressNote: "It really is Marcus's account. That's the trick: someone took it over and is messaging his family and friends.",
    time: "8:46",
    body: "Hey cuz, I got locked out of my account and I put your number down to get the reset code. You just got a 6-digit code by text. Can you send it to me right now? I need it before it expires",
    pressure: ["right now", "before it expires"],
    fake: true,
    why: "Someone in Marcus's account wants the code sent to your phone. That code opens your account, not his.",
    clues: [
      "A code that comes to your phone is your key, not anyone else's.",
      "Whoever gets it can reset your password and lock you out.",
      "Nobody needs your codes. Not family, not the bank, not the phone company.",
    ],
    safeMove: "Never share a code, not even with family. Call Marcus on the number you already have and tell him his account may be taken over.",
    lesson: "Never share a code. Anyone asking for one is trying to get into your account.",
  },
  {
    id: "code",
    channel: "text",
    from: DM_APP,
    address: "Short code 55501, the number your Pixl codes usually come from",
    addressNote: "It comes from the usual number, but numbers can be faked. What makes it safe is that it has no link and asks you for nothing.",
    time: "8:45",
    body: "Pixl: 482913 is your login code. Don't share it with anyone. We will never ask you for it.",
    pressure: [],
    fake: false,
    why: "The text is real. Someone just tried to get into your Pixl account, which is why 'Marcus' wants this code.",
    clues: [
      "Real code texts tell you never to share them.",
      "No link, and it doesn't ask you to do anything.",
      "You didn't ask for it, so someone else is trying to sign in as you.",
    ],
    safeMove: "Keep the code to yourself. Open Pixl yourself, change your password, and turn on two-step verification if it's off.",
    lesson: "Real code texts are worth reading closely. One you didn't ask for means someone is trying your account.",
  },
  {
    id: "fraud",
    channel: "text",
    from: "Wrenfield Bank",
    address: "Short code 55514, the number your Wrenfield alerts usually come from",
    addressNote: "It comes from the usual number, but numbers can be faked. What makes it safe is that it has no link and asks for nothing a thief could use.",
    time: "8:10",
    body: "Wrenfield Bank fraud alert: did you use your card ending 4471 for $212.60 at Hartley Tire & Auto? Reply YES or NO. Your card is on hold until you answer. We will never ask for your PIN, password or full card number.",
    pressure: ["fraud alert", "on hold until you answer"],
    pressureNote: "This one is urgent, and it's real. Real fraud alerts move fast. Look at what it asks for: a yes or a no, and nothing a thief could use.",
    fake: false,
    why: "A real fraud alert. It's urgent, but it has no link and asks only for a yes or a no.",
    clues: [
      "No link to tap.",
      "It asks for a yes or a no. Not a card number, a PIN, a password or a code.",
      "You can check it without the text: call the number on the back of your card.",
    ],
    safeMove: "Replying YES or NO is fine. If you're not sure, call the number on the back of your card instead. If someone calls you afterward asking for a code, your PIN or a transfer to a 'safe account', hang up. That part is the scam.",
    lesson: "Real alerts can be urgent. They don't send you to a link, and they never ask for your PIN, password or a code.",
  },
  {
    id: "shutoff",
    channel: "email",
    from: "Corwin Valley Electric",
    address: "billing@corwinvalley-billing.example",
    addressNote: "The address on your paper bill ends in @corwinvalley.example. This one ends in @corwinvalley-billing.example: a different site with a similar name.",
    time: "7:52",
    subject: "Final notice: power will be disconnected today",
    body: "Your account is past due by $186.40. A crew is scheduled to disconnect power at your address by 2:00 p.m. today. To stop the disconnection, buy a prepaid gift card for the full amount and call our disconnection desk at (555) 014-2296 with the card number. Do not call your local office. They cannot stop this order.",
    pressure: ["past due", "by 2:00 p.m. today", "Do not call your local office"],
    fake: true,
    why: "A fake shutoff threat. No utility takes payment in gift cards, and a real shutoff comes with written notice well ahead of time.",
    clues: [
      "No real utility takes payment in gift cards. A gift card number is cash a thief can spend at once.",
      "A same-day threat is there to panic you.",
      "It tells you not to call your local office. A real company wants you to call.",
    ],
    safeMove: "Don't call the number in the message. Call the number on your paper bill and ask about your balance. If you really are behind, ask about a payment plan.",
    lesson: "Anyone who wants to be paid in gift cards is a scammer. Check a bill by calling the number printed on it.",
  },
  {
    id: "toll",
    channel: "text",
    from: "+1 (555) 017-3308",
    address: "+1 (555) 017-3308, not in your contacts",
    addressNote: "A number you don't know. A toll agency only has your phone number if you set up an account with it.",
    time: "Yesterday",
    body: "Tri-County Toll Services: our records show an unpaid toll of $4.35 on your vehicle. Pay by midnight tonight to avoid a $50 late fee and a hold on your registration.",
    link: {
      text: "tricounty-tollpay.example/bill",
      goesTo: "http://tricounty-tollpay.example/bill?ref=58120",
      note: "A site built to look official. It asks for your card number to 'pay' the $4.35.",
    },
    pressure: ["unpaid toll", "by midnight tonight", "$50 late fee", "hold on your registration"],
    fake: true,
    why: "A fake toll notice. The $4.35 is bait. The real target is your card number.",
    clues: [
      "A small amount makes paying feel harmless.",
      "It doesn't name your plate, the road or the date. A real toll bill does.",
      "A deadline and a late fee push you to pay before you check.",
    ],
    safeMove: "Don't tap the link. If you think you might owe a toll, go to the toll agency's site yourself or wait for the bill in the mail.",
    lesson: "Surprise fees by text are a common trick. Check with the agency yourself, on a site you open on your own.",
  },
  {
    id: "job",
    channel: "email",
    from: "Hiring Team",
    address: "offers@quickhire-jobs.example",
    addressNote: "A sender you've never heard from, at a site that isn't any place you applied.",
    time: "Yesterday",
    subject: "You're hired: remote data entry, $45 an hour",
    body: "Good news. Your resume was selected and no interview is needed. Work from home on your own schedule for $45 an hour. Before your first shift, send a $95 fee for your starter kit and laptop setup by payment app or gift card. Reply today to hold your spot.",
    pressure: ["Reply today", "hold your spot"],
    fake: true,
    why: "A fake job. Real jobs pay you. They never charge you to start.",
    clues: [
      "It doesn't name the company or the job.",
      "Real employers never charge a fee for a starter kit, equipment or training.",
      "High pay for easy work, with no interview.",
    ],
    safeMove: "Don't reply or pay. Look for work on job sites you open yourself, at a workforce center, or through people you know. If an offer looks real, look the company up and call its main number.",
    lesson: "A job that asks you to pay to start is a scam, however good the pay sounds.",
  },
  {
    id: "mom",
    channel: "text",
    from: "Mom",
    address: "+1 (555) 010-4417, saved in your contacts",
    addressNote: "The number saved in your contacts. That's a good sign, not proof, because numbers can be faked. What makes it safe is what it asks for: nothing risky.",
    time: "Mon",
    body: "Sunday dinner is at 4. Bring the kids. I'm making the mac and cheese.",
    pressure: [],
    fake: false,
    why: "A normal text in her usual style. No link, and nothing about money, codes or passwords.",
    clues: [
      "No link, no money, no code.",
      "Sounds like her.",
      "If a text from 'Mom' ever asked for money or a code, you'd call her first.",
    ],
    safeMove: "Nothing to worry about. Bring the kids.",
    lesson: "Not everything is a scam. Real messages don't ask for money, codes or logins.",
  },
];

/** The inbox for an audience. Teens get theirs unless the course says adult. */
export function messagesFor(audience: Audience): Message[] {
  return audience === "adult" ? ADULT_MESSAGES : TEEN_MESSAGES;
}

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

/**
 * What the pressure check says before a message is sorted. It reads as one
 * clue of three, never a verdict: real messages can be urgent and fakes can
 * be calm, so neither answer settles it.
 */
export function pressureResult(m: Message): string {
  return m.pressure.length
    ? "The highlighted words push you to act fast. Scams lean on that, but real alerts can be urgent too. Treat it as one clue of three. Check the sender and what the message asks for."
    : "Nothing here pushes you to act fast. That doesn't clear it, because some fakes are calm and friendly. Treat it as one clue of three. Check the sender and what the message asks for.";
}

export interface Score {
  sorted: number;
  correct: number;
  caught: number;
  fakes: number;
  missedFakes: Message[];
  flaggedReal: Message[];
}

export function scoreOf(messages: Message[], sorted: Record<string, Verdict>): Score {
  let done = 0;
  let correct = 0;
  let caught = 0;
  let fakes = 0;
  const missedFakes: Message[] = [];
  const flaggedReal: Message[] = [];
  for (const m of messages) {
    if (m.fake) fakes++;
    const v = sorted[m.id];
    if (!v) continue;
    done++;
    const right = (v === "fake") === m.fake;
    if (right) correct++;
    if (m.fake && v === "fake") caught++;
    if (m.fake && v === "real") missedFakes.push(m);
    if (!m.fake && v === "fake") flaggedReal.push(m);
  }
  return { sorted: done, correct, caught, fakes, missedFakes, flaggedReal };
}

/** A short read on how the member went about it, for the end of the inbox. */
export function habits(
  messages: Message[],
  sorted: Record<string, Verdict>,
  senderChecked: Record<string, boolean>,
  linkChecked: Record<string, boolean>
): string[] {
  const s = scoreOf(messages, sorted);
  const senders = messages.filter((m) => senderChecked[m.id]).length;
  const withLinks = messages.filter((m) => m.link);
  const links = withLinks.filter((m) => linkChecked[m.id]).length;
  const out: string[] = [];
  out.push(
    senders >= messages.length - 2
      ? `You checked the real sender on ${senders} of ${messages.length} messages. Keep that habit. It catches lookalikes, but not a taken-over account or a faked number, so look at what the message asks for too.`
      : `You checked the real sender on ${senders} of ${messages.length} messages. Make it a reflex: a name can say anything, so look at the address behind it.`
  );
  out.push(
    links === withLinks.length
      ? `You previewed every link before deciding. Keep doing that.`
      : `You previewed ${links} of ${withLinks.length} links. Hover or press and hold a link to see where it really goes before you tap.`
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

/** A small seeded random sequence (mulberry32), so a round's inbox is the same on every render. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Messages that explain each other stay in every round: the friend asking
 * for a code, and the code text that shows why.
 */
const KEPT_TOGETHER = new Set(["maya", "cousin", "code"]);
/** How many messages a challenge round leaves out of the full inbox. */
const LEFT_OUT = 2;
/** Every round keeps at least this many real messages, so "all fake" never works. */
const MIN_REAL = 3;

/**
 * Round `round` of the timed challenge: a different mix of messages (two of
 * the full inbox left out, always one fake among them) in a different order.
 */
export function roundInbox(messages: Message[], round: number): Message[] {
  const rand = seeded(2311 + round * 7919);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const out = new Set<string>();
  const droppable = messages.filter((m) => !KEPT_TOGETHER.has(m.id));
  const fake = pick(droppable.filter((m) => m.fake));
  if (fake) out.add(fake.id);
  while (out.size < LEFT_OUT) {
    const realsLeft = messages.filter((m) => !m.fake && !out.has(m.id)).length;
    const options = droppable.filter((m) => !out.has(m.id) && (m.fake || realsLeft > MIN_REAL));
    const next = pick(options);
    if (!next) break;
    out.add(next.id);
  }
  return shuffled(
    messages.filter((m) => !out.has(m.id)).map((m) => m.id),
    rand
  ).map((id) => messages.find((m) => m.id === id)!);
}

/**
 * The open inbox, dealt again: deal 0 is the authored order, and every
 * "Start over" after it shuffles the same messages into a new order, so a
 * clean pass means reading them, not remembering their places.
 */
export function dealInbox(messages: Message[], deal: number): Message[] {
  if (deal <= 0) return messages;
  const rand = seeded(9173 + deal * 104729);
  return shuffled(
    messages.map((m) => m.id),
    rand
  ).map((id) => messages.find((m) => m.id === id)!);
}
