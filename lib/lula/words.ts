// What a message between friends can't hold. The server checks every message
// with this before it's kept, and the box checks it first so the answer is quick.
// It's a net with holes: it can't spot a real name or a school. That's why there
// are reports, blocks and the parent's switch.

export const MAX_MESSAGE = 240;

const DIGIT = "zero|oh|one|two|three|four|five|six|seven|eight|nine";
const LINK = /https?:|www\.|\b[a-z0-9-]{2,}\s*(\.|\(dot\)|\sdot\s)\s*(com|net|org|gg|me|io|co|tv|app|ly)\b|\b[a-z0-9-]{2,}\.(xyz|info|link|site|club|dev|cc|biz|edu|gov)\b|\byoutu\.be\b|\b[a-z0-9-]{2,}\.[a-z]{2,}\/\S/i;
const EMAIL = /\S+\s*(@|\(at\)|\sat\s)\s*(gmail|yahoo|hotmail|outlook|icloud|proton|aol)\b|\S@\S/i;
const HANDLE = /(^|\s)@\w{2,}/;
const APPS = /\b(instagram|insta|snapchat|tiktok|tik tok|discord|whatsapp|telegram|kik|facetime|facebook|messenger|signal app|wechat|roblox|onlyfans)\b|\b(my|ur|your|add|got|on|have)\s+(me\s+on\s+)?(snap|ig)\b/i;
const ADDRESS = /\b\d{1,5}\s+([a-z]+\s+){1,3}(st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|ct|court|way|pl|place)\b/i;
const PHONE_WORDS = new RegExp(`((${DIGIT}|\\d)[\\s,.-]*){7,}`, "i");

// Letters people swap in to get past a list.
const SWAP: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", $: "s", "!": "i", "|": "i" };
const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, "").toLowerCase();
/** Slurs, sexual words, and telling someone to hurt themselves. Whole words, with their usual endings. */
const MEAN = [
  "n+i+g+(er|a|uh|let)", "f+a+g+(ot|got|gy)?", "r+e+t+a+r+d(ed)?", "ch+i+n+k", "sp+i+c+k?", "k+i+k+e", "tr+a+n+n+(y|ie)", "d+y+k+e", "c+o+o+n", "wetback", "gook",
  "f+u+c+k+(er|ing|in|ed|face|boy)?", "motherf\\w+", "sh+i+t+(ty|ter)?", "bullsh\\w+", "b+i+t+c+h+(es|y|in)?", "c+u+n+t", "wh+o+r+e", "sl+u+t+(ty)?", "d+i+c+k+(head)?", "c+o+c+k+(sucker)?", "p+u+s+s+y", "asshole", "p+o+r+n+(o|hub)?", "n+u+d+e+", "sexy?", "sext(ing)?", "horny", "boob(ie)?", "titt(y|ie)", "blowjob", "dildo", "cum", "rape[dr]?", "send (me )?(a )?pic(ture)?", "kys", "kill (your|ur) ?self", "go die",
];
const MEAN_RE = new RegExp(`(^|[^a-z])(${MEAN.join("|")})s?(?![a-z])`, "i");
/** Somebody may be hurting. The message still goes, and both of them see who to call. */
const HURT = /\b(kill(ing)? my ?self|end my life|want(ed)? to die|wanna die|suicid(e|al)|hurt(ing)? my ?self|cut(ting)? my ?self|self harm|don'?t want to (be here|live|exist)( any ?more)?|he hits me|she hits me|they hit me|being abused)\b/i;

export const cleanMessage = (s: string) => s.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u00ad]+/g, "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
export const sounding = (s: string) => HURT.test(plain(s).replace(/[’‘]/g, "'"));

const swapLetters = (s: string) => s.replace(/[013457 8@$!|]/g, (c) => SWAP[c] ?? c);
const unspell = (s: string) => s.replace(/\b(?:[a-z][\s.*_-]+){2,}[a-z]\b/g, (m) => m.replace(/[^a-z]/g, ""));

/** Slurs, sexual words, or telling someone to hurt themselves, at any length. For the places adults write too. */
export function meanWords(body: string): boolean {
  const s = plain(body);
  const swapped = swapLetters(s);
  return MEAN_RE.test(s) || MEAN_RE.test(swapped) || MEAN_RE.test(unspell(swapped));
}

/** A link, an email, a username, another app, a phone number or a street address, at any length. */
export function contactIn(body: string): boolean {
  const s = plain(body);
  const digits = s.replace(/[\s().,+_*/\\-]/g, "");
  return LINK.test(s) || EMAIL.test(s) || HANDLE.test(s) || APPS.test(s) || /\d{7,}/.test(digits) || PHONE_WORDS.test(s) || ADDRESS.test(s);
}

/** Null when it can go. Otherwise, what to tell them. */
export function stopMessage(body: string): string | null {
  if (!body) return "Type something first.";
  if (body.length > MAX_MESSAGE) return "That's too long. Send it in two.";
  const s = plain(body);
  const digits = s.replace(/[\s().,+_*/\\-]/g, "");
  if (LINK.test(s)) return "Links don't go through here.";
  if (EMAIL.test(s) || HANDLE.test(s) || APPS.test(s)) return "Keep it on LULA. Other apps, emails and usernames don't go through.";
  if (/\d{7,}/.test(digits) || PHONE_WORDS.test(s)) return "That looks like a phone number. Those don't go through.";
  if (ADDRESS.test(s)) return "That looks like an address. Those don't go through.";
  const swapped = s.replace(/[013457 8@$!|]/g, (c) => SWAP[c] ?? c);
  // Also with the dots and spaces taken out of s.p.e.l.l.e.d words.
  const joined = swapped.replace(/\b(?:[a-z][\s.*_-]+){2,}[a-z]\b/g, (m) => m.replace(/[^a-z]/g, ""));
  if (MEAN_RE.test(s) || MEAN_RE.test(swapped) || MEAN_RE.test(joined)) return "Those words don't go through here. Try saying it another way.";
  return null;
}
