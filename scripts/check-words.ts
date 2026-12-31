// Messages between friends: what has to go through, and what can't.
//   npx tsx scripts/check-words.ts
import { cleanMessage, sounding, stopMessage } from "../lib/lula/words";

const GO = ["hey wanna race?", "gg that was close", "oh snap you got me", "meet at the arcade in 5", "I got 1:02 on skyline run", "my score was 98661", "I have 2 brothers", "that class is hard", "we should assess the server first", "Scunthorpe is a town", "cockpit is cool", "I passed my test!", "grape soda", "peacock", "what's 15 x 12", "I'm in 9th grade", "Dickens is a good book", "shiitake mushrooms", "are you on tonight", "one two three go", "level 12 has 1500 points", "that's a sick drone", "see you at 3 30", "raccoon", "go left at the fountain", "I live for this game", "my way or the highway", "2 fast 2 furious", "class sextant lesson", "documents", "it's 7 in the morning", "circumference is 2 pi r", "you're killing it", "suspicious", "I at least tried", "analysis", "u r so fast lol", "turn on signal split", "10 more points to go", "that boss took me 45 minutes, 3 tries"];
const STOP = ["call me 310 555 0188", "3 1 0 5 5 5 0 1 8 8", "three one zero five five five zero one eight eight", "my number is (310) 555-0188", "tj@gmail.com", "tj at gmail", "add me on snap", "my snap is coolkid", "whats ur ig", "follow @coolkid99", "join my discord", "https://x.co/a", "go to coolsite.com", "coolsite dot com", "I live at 1420 West Oak St", "kys", "kill yourself", "k y s", "f u c k you", "fuuuck", "sh1t", "b!tch", "you retard", "send me a pic", "send nudes", "n i g g e r", "f.a.g.g.o.t", "roblox me", "ｆｕｃｋ", "fu\u200bck this", "x".repeat(241), ""];
const CARE = ["I want to die", "i wanna kill myself", "I don’t want to be here anymore", "he hits me"];
const CALM = ["this level is killing me", "I died again lol", "that boss hits hard"];
let bad = 0;
const wrong = (why: string, m: string) => (bad++, console.log(`WRONG ${why}: ${JSON.stringify(m.slice(0, 60))} ${stopMessage(cleanMessage(m)) ?? ""}`));
for (const m of GO) if (stopMessage(cleanMessage(m))) wrong("should go through", m);
for (const m of STOP) if (!stopMessage(cleanMessage(m))) wrong("should be stopped", m);
for (const m of CARE) if (!sounding(m) || stopMessage(cleanMessage(m))) wrong("should go, with help shown", m);
for (const m of CALM) if (sounding(m)) wrong("shouldn't show help", m);
console.log(bad ? `${bad} wrong.` : `Words check out: ${GO.length} go, ${STOP.length} stop, ${CARE.length} show help.`);
process.exit(bad ? 1 : 0);
