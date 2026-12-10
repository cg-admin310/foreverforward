// Tech Ready Youth: pre-test, post-test and final exam.
//
// The pre-test and post-test are twelve different questions on the same
// twelve skill objectives (chapters 2 to 6), one question each, in the same
// order, so the gain between them can be reported to funders. Each post-test
// question asks about the same sub-skill as its pre-test question, in a new
// situation (2026-12-09: post-test q4 and q7 rewritten for that, and q6, q9
// and q10 traded places with the final's q9, q13 and q14, unchanged). The two
// planning objectives (future.*, file.*) are measured in the final and in
// My Future File, not in the pre/post pair.
//
// The final covers every objective, with two questions for the four that
// matter most for a teen's daily life: lag (signal.2), account safety
// (vault.2), trusting and using AI (mind.3) and debugging (maker.1).
//
// Every wrong option is a real mix-up a teen could make (memory vs storage,
// modem vs router, speed vs latency, HTTPS vs VPN, sort vs filter, infill vs
// supports), and items use the course's own terms, which are the CompTIA
// Tech+ words it introduces. Every fact an item relies on is taught in the
// course or its lessons. Never refer to an option by letter or position:
// positions get re-balanced by script.
//
// Each question's `key` is a stable id within its form (never rename one) and
// `objective` names the chapter objective it measures.

import type { SeedQuestion } from "./lessons";

export const TRY_PRETEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "machine.1",
    prompt: "A laptop label reads \"8-core processor, 16 GB RAM, 512 GB SSD.\" Which part decides how many games and videos it can keep?",
    options: [
      "The processor, since each core keeps its own files",
      "The RAM, since memory is where saved files go",
      "The SSD, since storage keeps files with the power off",
      "The GPU, since games are installed on the graphics chip",
    ],
    correct_index: 2,
    explanation:
      "Storage, here a 512 GB SSD, keeps files and apps when the power is off, so it decides how much fits. RAM is also measured in GB, which is why people mix them up, but memory only holds what's open right now and empties when the power goes off.",
  },
  {
    key: "q2",
    objective: "machine.2",
    prompt: "Your controller works in every game except one, where a button keeps getting ignored. What's the most likely cause, and the first fix to try?",
    options: [
      "A hardware fault in the button, so get it repaired",
      "A weak Bluetooth link, so pair the controller again",
      "A software problem in that game, so update or reinstall it",
      "A low battery, so charge the controller all the way",
    ],
    correct_index: 2,
    explanation:
      "The same hardware works in every other game, so the problem is that one game's software, and an update or reinstall is free. A broken button, a weak Bluetooth link or a low battery would show up in every game, not just one.",
  },
  {
    key: "q3",
    objective: "signal.1",
    prompt: "Every device at home lost internet at once. The modem's lights look normal, but the router's lights are all off. Where do you start?",
    options: [
      "The router: check its power and its cable",
      "The modem: restart it, since it brings the internet in",
      "Each device: turn its Wi-Fi off and on again",
      "The ISP: call to report that the area is down",
    ],
    correct_index: 0,
    explanation:
      "The router shares the connection with every device, so when its lights are off everything behind it goes dark; check its power and cables first. The modem brings the internet in, but its lights are normal, so it isn't the broken link.",
  },
  {
    key: "q4",
    objective: "signal.2",
    prompt: "Your online match starts lagging every time your brother starts a huge game download. What fixes the lag?",
    options: [
      "Pausing the download until your match is over",
      "Upgrading to a plan with faster download speed",
      "Moving your console from its cable to Wi-Fi",
      "Lowering the game's resolution to use less data",
    ],
    correct_index: 0,
    explanation:
      "A big download takes all it can get and fills the shared line, so your match's small messages wait and latency jumps; pausing it clears the line. A faster plan often doesn't help, because the download fills that too.",
  },
  {
    key: "q5",
    objective: "signal.3",
    prompt: "You're on a café's free Wi-Fi and want to sign in to your school account. Which step protects you most?",
    options: [
      "Turn on a VPN, since a VPN makes any site safe",
      "Ask staff for the real Wi-Fi name, then type the address",
      "Join whichever network has the most signal bars",
      "Sign in through any link whose page shows a padlock",
    ],
    correct_index: 1,
    explanation:
      "On public Wi-Fi the bigger risks are a fake hotspot and a fake site, so the real network name and an address you type yourself matter most. A VPN hides which sites you visit from the network, but it won't stop you from signing in to a fake site.",
  },
  {
    key: "q6",
    objective: "vault.1",
    prompt: "You made a beat in a free app, and it only exists inside that app. The app says it's shutting down next month. What should you do?",
    options: [
      "Export a copy and save it somewhere you control",
      "Nothing, since the app's servers keep a backup",
      "Turn on two-step sign-in so the beat stays safe",
      "Sign in on a second device so it's saved there too",
    ],
    correct_index: 0,
    explanation:
      "If your work only lives inside one app, that company controls it, so you need your own copy somewhere else. The app's servers are the company's computers, and when the app shuts down, its copies go with it.",
  },
  {
    key: "q7",
    objective: "vault.2",
    prompt: "A friend's account DMs you: \"I'm locked out, can you send me the code that just got texted to you?\" What should you do?",
    options: [
      "Send it, since the message came from your friend's account",
      "Ask a question only your real friend would know, then send it",
      "Send it, then turn on two-step sign-in right after",
      "Don't send it, and check with them by call or in person",
    ],
    correct_index: 3,
    explanation:
      "A sign-in code is the second lock on your account, so you never share one, not even with a friend, and a stolen friend's account is a common way to ask. A quiz question over DM doesn't help, because whoever has the account can read old chats and guess the answer.",
  },
  {
    key: "q8",
    objective: "mind.1",
    prompt: "An app that names dog breeds was trained almost only on photos of big dogs. What will it most likely do with a photo of a small dog?",
    options: [
      "Work just as well, since it understands what a dog is",
      "Make more mistakes, since its training data had few",
      "Look up small dogs online to fill in the gap",
      "Say it's unsure, since it knows what it hasn't seen",
    ],
    correct_index: 1,
    explanation:
      "AI learns patterns from its training data, so gaps in the examples become weak spots. It doesn't look things up or know what it's missing, so it can be wrong without knowing it.",
  },
  {
    key: "q9",
    objective: "mind.2",
    prompt: "Your team's table has columns for Name, Age and Paid (yes or no). You want a list of only the players who haven't paid. What do you do?",
    options: [
      "Sort the Paid column so \"no\" comes first",
      "Sort by Name, then read down the Paid column",
      "Delete the rows where Paid says \"yes\"",
      "Filter the Paid column to \"no\"",
    ],
    correct_index: 3,
    explanation:
      "Filtering hides the rows that don't match, so only the unpaid players are left, and the data isn't changed. Sorting puts the \"no\" rows on top, but every player is still in the list.",
  },
  {
    key: "q10",
    objective: "mind.3",
    prompt: "A chatbot gives you three facts for a history project, and one of them comes with a link to a source. What's the right move?",
    options: [
      "Use all three, since one of them came with a source",
      "Ask the chatbot if it's sure, and keep what it confirms",
      "Check each fact in a real source, and follow class rules",
      "Rewrite the facts in your own words so they're yours",
    ],
    correct_index: 2,
    explanation:
      "A chatbot predicts likely words and can be wrong in the same sure voice, even when it shows a source, so you open a real source and check. Asking it whether it's sure just gets more predicted words, not a check.",
  },
  {
    key: "q11",
    objective: "maker.1",
    prompt: "Your steps for a playlist say: \"Start at song 1. Play the song. Go to the next song. Repeat.\" After the last song, it never stops. What's the bug?",
    options: [
      "The computer skipped the step that ends the playlist",
      "The steps are in the wrong order, so it starts over",
      "The songs are saved as the wrong data type",
      "The loop has no rule that says when to stop",
    ],
    correct_index: 3,
    explanation:
      "A loop repeats exactly as written, so without a rule for when to stop it keeps going; the fix is an if that stops after the last song. Computers don't skip steps on their own, so the bug is in the instructions.",
  },
  {
    key: "q12",
    objective: "maker.2",
    prompt: "You're 3D printing a phone stand with a flat ledge that sticks straight out, and the ledge keeps sagging. What fixes it?",
    options: [
      "More infill, so the ledge is solid enough to hold",
      "Supports under the ledge, or turning the model",
      "Thinner layers, so each one sticks to the last",
      "Slicing it again with the same settings",
    ],
    correct_index: 1,
    explanation:
      "A printer can't print on air, so a part leaning out past about 45 degrees needs supports or a better angle. Infill fills the inside of the part, which makes it stronger but doesn't put anything under the ledge.",
  },
];

export const TRY_POSTTEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "machine.1",
    prompt: "You have 30 browser tabs, a game and a music app open, and your laptop crawls. Storage still has plenty of room. Which part is most likely the problem?",
    options: [
      "Storage, since open apps are saved there while they run",
      "The GPU, since it has to draw every open window",
      "Memory (RAM), since it holds everything open right now",
      "The Wi-Fi, since every open tab is using the internet",
    ],
    correct_index: 2,
    explanation:
      "Memory is the short-term workspace for whatever is open, and when it fills up the computer slows down. Storage keeps files when the power is off, and it already has room here.",
  },
  {
    key: "q2",
    objective: "machine.2",
    prompt: "Your phone's camera app shows a black screen every time, but video calls in another app use the camera fine. What should you try first?",
    options: [
      "Get the camera itself repaired or replaced",
      "Update or reinstall the camera app",
      "Free up storage so the camera has room",
      "Clean the lens in case something blocks it",
    ],
    correct_index: 1,
    explanation:
      "The camera hardware works in another app, so the problem is software, and updating or reinstalling is free. If the camera itself were broken or blocked, it would fail in every app.",
  },
  {
    key: "q3",
    objective: "signal.1",
    prompt: "Phones on Wi-Fi lost internet, but the desktop plugged into the router with a cable still works. Which link is most likely broken?",
    options: [
      "The modem, since it brings the internet in",
      "The ISP's line coming into the home",
      "The desktop's cable to the router",
      "The router's Wi-Fi to the phones",
    ],
    correct_index: 3,
    explanation:
      "The desktop reaches the internet through the router, so the ISP's line, the modem and the router are all working, which leaves the Wi-Fi link. If the modem were down, the desktop would be dark too.",
  },
  {
    key: "q4",
    objective: "signal.2",
    prompt: "Your video call freezes every time your sister's console downloads a big update. Your family is about to pay for a faster plan. What should you try first?",
    options: [
      "Pause the update until your call is over",
      "Upgrade anyway, since more Mbps ends the freezing",
      "Move your laptop closer to the router",
      "Restart the modem each time the call freezes",
    ],
    correct_index: 0,
    explanation:
      "The update fills the shared line, so the call's data waits behind it and latency jumps. Pausing it fixes that on the plan you already have. A faster plan often doesn't help, because a big download takes all the room it can get.",
  },
  {
    key: "q5",
    objective: "signal.3",
    prompt: "On airport Wi-Fi, you visit a site with a padlock and \"https\" in the address. What can others on the network still see?",
    options: [
      "Which site you visit, but not what you type",
      "Your password, letter by letter, as you type it",
      "Nothing at all, not even which site you visit",
      "Everything, unless you also turn on a VPN",
    ],
    correct_index: 0,
    explanation:
      "HTTPS scrambles what you send, so others on the Wi-Fi mostly can't read it, but the network can still see which sites you visit. Hiding that is what a VPN adds, and even then whoever runs the VPN can see it.",
  },
  {
    key: "q6",
    objective: "vault.1",
    prompt: "Your group's science project lives in one shared online doc. What's the smartest way to protect it before it's due?",
    options: [
      "Download a copy and keep it somewhere you control",
      "Share the link with more people so more of them have it",
      "Nothing, since the cloud keeps it in two data centers",
      "Turn on two-step sign-in so the doc can't be lost",
    ],
    correct_index: 0,
    explanation:
      "The cloud is someone else's computers, and accounts get locked and files get deleted, so a copy you control is your backup. The cloud's spare copy protects against a fire, not against someone deleting the doc or losing access to the account.",
  },
  {
    key: "q7",
    objective: "vault.2",
    prompt: "You turned on two-step sign-in for your game account. A code you didn't ask for arrives by text, then a DM says: \"Game support here. We sent that code by mistake. Send it back so we can cancel it.\" What should you do?",
    options: [
      "Send it, since real support would know about the code",
      "Don't send it, and check in the game's app yourself",
      "Ask them to prove they're support, then send it",
      "Send it, then change your password right after",
    ],
    correct_index: 1,
    explanation:
      "That code is the second step of two-step sign-in, and it's what stops someone who already has your password. Nobody real needs it sent back, so you never share it. Asking for proof doesn't help, because a scammer can fake that too, and once the code is sent, changing the password comes too late.",
  },
  {
    key: "q8",
    objective: "mind.1",
    prompt: "A face filter works on most of your friends but keeps slipping off one friend's face. Based on how AI learns, what's the most likely reason?",
    options: [
      "Their phone's camera has too few pixels",
      "The filter decided their face didn't count",
      "The app hasn't looked their face up online yet",
      "Few faces like theirs were in its training data",
    ],
    correct_index: 3,
    explanation:
      "An AI works best on the kinds of examples it learned from, so faces missing from its training data are harder for it. It doesn't look anything up or decide to leave anyone out; it only matches patterns it was shown.",
  },
  {
    key: "q9",
    objective: "mind.2",
    prompt: "A shoe app has a table with columns for Brand, Price, Size and In stock. You want the cheapest shoe in your size that you can actually buy. What do you do?",
    options: [
      "Sort by price, lowest first, and take the top row",
      "Filter to your size, then take the top row",
      "Filter to your size and in stock, then sort by price",
      "Sort by size, then sort again by price",
    ],
    correct_index: 2,
    explanation:
      "Filtering hides the rows that don't fit, like the wrong size or sold out, and sorting by price then puts the cheapest of the rest on top. Sorting by price alone can leave a sold-out or wrong-size shoe at the top.",
  },
  {
    key: "q10",
    objective: "mind.3",
    prompt: "A chatbot gives you a quote for your essay and names the book it's from. What should you do before using it?",
    options: [
      "Use it, since the chatbot named the book it's from",
      "Ask the chatbot again, and use it if the answers match",
      "Ask for the page number, since that proves it's real",
      "Find the quote in the book or another trusted source",
    ],
    correct_index: 3,
    explanation:
      "Chatbots predict likely words and can make up a quote, a book or a page number that sounds right; that's a hallucination. Asking again or asking for more detail just gets more predictions, so you confirm it in a real source.",
  },
  {
    key: "q11",
    objective: "maker.1",
    prompt: "A game should give a bonus at 10 points or more. The step says: \"If the score is over 10, give the bonus.\" A player with exactly 10 gets nothing. What's the fix?",
    options: [
      "Add a loop so the step runs a second time",
      "Store the score as text instead of a number",
      "Change \"over 10\" to \"10 or more\" in the if",
      "Move the bonus step before the score is counted",
    ],
    correct_index: 2,
    explanation:
      "The computer did exactly what the if said, and \"over 10\" leaves out 10, so the rule itself has to change. Running the same step again gives the same result, because computers don't guess what you meant.",
  },
  {
    key: "q12",
    objective: "maker.2",
    prompt: "You're printing a grip for a controller, and it will get squeezed hard. Which setting change makes it stronger?",
    options: [
      "Thinner layers, so the outside is smoother",
      "More infill, so the inside is more solid",
      "More supports, so the grip has extra plastic",
      "Thicker layers, so each one is sturdier",
    ],
    correct_index: 1,
    explanation:
      "Infill fills the inside of a print, and more of it makes a part stronger at the cost of plastic and time. Supports are temporary scaffolding under overhangs that come off after printing, so they add nothing to the finished grip.",
  },
];

// The last sitting serves the 12 post-test questions plus 8 of these, picked
// by finalSitting() in lib/actions/network/learning.ts: the objective with the
// fewest questions so far goes first, ties in this array's order. The four
// planning questions (future.*, file.*) are always picked. The other four are
// the first four below with different skill objectives, so they are placed
// deliberately: download, upload and lag (q7), phishing tells (q10), honest
// use of AI (q14) and robot rules (q16). A second question on an objective
// already picked is never served, which is why two-step sign-in is in
// post-test q7 and filter then sort is post-test q9. Simulate finalSitting()
// against these arrays before reordering. Keys are stable ids, not positions.
export const TRY_FINAL: SeedQuestion[] = [
  {
    key: "q1",
    objective: "future.1",
    prompt: "A school at the end of a long rural road has no cable or fiber anywhere nearby. Which technology being built right now could get it online?",
    options: [
      "A mesh Wi-Fi system stretched down the road",
      "A VPN that links it to a school in town",
      "Low orbit satellite internet with a roof dish",
      "Bluetooth links passed from house to house",
    ],
    correct_index: 2,
    explanation:
      "Low orbit satellites carry data by radio between a dish on the roof and a ground station, so they reach places cables never got to. A mesh system or a VPN only works on top of an internet connection the school doesn't have yet.",
  },
  {
    key: "q2",
    objective: "future.2",
    prompt: "Jordan is 14, loves games and wants to start building them now, with no money to spend. Which step fits best?",
    options: [
      "Make a game this week in a free tool like Scratch",
      "Sign up for Future Tech Lab, since it's free",
      "Wait for college, where coding is first taught",
      "Save up for a gaming PC, since game making needs one",
    ],
    correct_index: 0,
    explanation:
      "Free browser tools like Scratch and MakeCode Arcade let you build a game now, at any age, with nothing to buy. Future Tech Lab is free for the teens in it, but it starts at 16, so it's a step for later.",
  },
  {
    key: "q7",
    objective: "signal.2",
    prompt: "Which TWO numbers on a speed test are better when they're higher?",
    options: [
      "Download and ping",
      "Upload and latency",
      "Ping and latency",
      "Download and upload",
    ],
    correct_index: 3,
    explanation:
      "Download and upload are speeds in Mbps, so higher is better. Ping is another name for latency, the delay before a reply comes back in milliseconds, and for that number lower is better.",
  },
  {
    key: "q10",
    objective: "vault.2",
    prompt: "You're expecting a package, and a text says: \"Delivery failed. Pay a $1.99 fee in the next hour at this link.\" Is it safe to tap, and why?",
    options: [
      "Yes, since you really are expecting a package",
      "Yes, as long as the page it opens has a padlock",
      "No: pressure, a surprise link and a fee are phishing signs",
      "No, since real companies only send notices by email",
    ],
    correct_index: 2,
    explanation:
      "Pressure, a link you didn't ask for and a request for money are the signs of phishing, so you open the store's app yourself and check. Real companies do send texts, so the channel alone tells you little, and a padlock doesn't prove a site is real.",
  },
  {
    key: "q14",
    objective: "mind.3",
    prompt: "Your teacher allows AI for brainstorming an essay, but not for writing it. You used a chatbot to get three ideas. What's the honest move?",
    options: [
      "Write it yourself, and note that AI helped you brainstorm",
      "Write it yourself, and skip mentioning AI for just ideas",
      "Let the chatbot write it, then put it in your own words",
      "Write it yourself, then have the chatbot polish it",
    ],
    correct_index: 0,
    explanation:
      "Your teacher's rules set the line, and crediting the help keeps you honest about what you made. Leaving out the AI help, even for ideas, makes it look like all the work was yours.",
  },
  {
    key: "q16",
    objective: "maker.1",
    prompt: "Your robot's rules say: \"Drive forward. If the sensor sees a wall, stop.\" It stops at the wall and just sits there. What's missing?",
    options: [
      "A rule that says what to do after it stops",
      "A second sensor so it sees the wall sooner",
      "A servo motor so it's able to turn in place",
      "Machine learning so it works out the next move",
    ],
    correct_index: 0,
    explanation:
      "A robot does exactly what you tell it, not what you meant, so with no next step it simply waits. New hardware or machine learning doesn't fix rules that never say what comes next.",
  },
  {
    key: "q3",
    objective: "machine.1",
    prompt: "Two laptops cost the same. One has 8 GB RAM and a 512 GB SSD; the other has 16 GB RAM and a 256 GB SSD. You keep lots of tabs open but save few files. Which fits you?",
    options: [
      "The first, since 512 GB is the bigger number",
      "The first, since storage is where open apps run",
      "The second, since RAM holds what's open right now",
      "Either one, since both numbers are measured in GB",
    ],
    correct_index: 2,
    explanation:
      "Memory (RAM) is the workspace for what's open right now, so more of it helps with many tabs and apps. Storage holds saved files, and both are measured in GB, which is why the bigger storage number looks better than it is for you.",
  },
  {
    key: "q4",
    objective: "machine.2",
    prompt: "Which TWO ports carry both data and power, so one cable can charge a phone and move its photos?",
    options: [
      "HDMI and USB-C",
      "USB-A and USB-C",
      "USB-A and the headphone jack",
      "HDMI and the headphone jack",
    ],
    correct_index: 1,
    explanation:
      "USB, in both its flat USB-A and small oval USB-C shapes, carries data and power together. HDMI carries picture and sound to a screen, and the headphone jack carries only sound.",
  },
  {
    key: "q5",
    objective: "signal.1",
    prompt: "What does a router do in a home network?",
    options: [
      "Shares one internet connection with every device",
      "Brings the internet in from the ISP's line",
      "Turns website names into IP addresses",
      "Links nearby devices to each other without a cable",
    ],
    correct_index: 0,
    explanation:
      "The router shares one connection with every device and sends the right data to the right one. Bringing the internet in from the ISP's line is the modem's job, and many homes have one box that does both, which is why they get mixed up.",
  },
  {
    key: "q6",
    objective: "signal.2",
    prompt: "Your plan is 400 Mbps and a game update is 50 GB. Roughly how long should the download take at full speed?",
    options: ["About 2 minutes", "About 17 minutes", "About 1 hour", "About 2 hours"],
    correct_index: 1,
    explanation:
      "Divide 400 Mbps by eight to get about 50 megabytes a second, and 50,000 megabytes at that rate takes about 1,000 seconds, or 17 minutes. Forgetting to divide by eight makes it look eight times faster than it is.",
  },
  {
    key: "q8",
    objective: "signal.3",
    prompt: "What does HTTPS do when you use a website on public Wi-Fi?",
    options: [
      "Proves the site is the real one and not a fake",
      "Hides which sites you visit from the network",
      "Scrambles what you send so others can't read it",
      "Turns the site's name into its IP address",
    ],
    correct_index: 2,
    explanation:
      "HTTPS encrypts what you send, so others on the same Wi-Fi mostly can't read your password or messages. The padlock means the connection is private, not that the site is real, and hiding which sites you visit is what a VPN adds.",
  },
  {
    key: "q9",
    objective: "vault.1",
    prompt: "Your photos back up to the cloud. A fire destroys the data center holding them. What most likely happens to your photos?",
    options: [
      "They're gone, since the cloud keeps just one copy",
      "They're safe only if they're still on your phone",
      "They're safe, from a backup in another data center",
      "They're safe, since the UPS batteries protect files",
    ],
    correct_index: 2,
    explanation:
      "Cloud companies keep backup copies in a second data center, often in another region, so one fire or flood can't destroy both. A UPS only keeps the power on for a few minutes in a blackout; it can't save files from a fire.",
  },
  {
    key: "q11",
    objective: "vault.2",
    prompt: "Someone stole your email password. Which one change, made beforehand, would have stopped them from getting in?",
    options: [
      "Two-step sign-in turned on for your email",
      "A password manager to remember it",
      "A longer password with symbols added",
      "Automatic updates turned on for your phone",
    ],
    correct_index: 0,
    explanation:
      "Two-step sign-in needs a second thing besides the password, so a stolen password alone isn't enough. A longer password or a password manager makes it harder to steal, but once the thief has it, there's still just one lock.",
  },
  {
    key: "q12",
    objective: "mind.1",
    prompt: "Which of these is training data for an email spam filter?",
    options: [
      "Rules a programmer wrote to block the word \"free\"",
      "The spam folder you see in your email app",
      "The finished model that sorts new emails",
      "Thousands of emails people labeled spam or not spam",
    ],
    correct_index: 3,
    explanation:
      "Training data is the examples an AI learns from, here labeled emails, and the filter finds patterns in them. Written rules are regular software, and the finished model is what training produces, not what it learns from.",
  },
  {
    key: "q13",
    objective: "mind.2",
    prompt: "A fitness app keeps a table of your runs: one row per run, with columns for date, start time, distance and location. What could someone who sees every row learn?",
    options: [
      "Only your total distance, since that's what it shows",
      "Only what you typed in yourself, like your name",
      "Nothing personal, since the rows are just numbers",
      "Where you usually are, and at what time of day",
    ],
    correct_index: 3,
    explanation:
      "Rows of times and locations add up to a pattern of where you go and when, so who can see them matters. Numbers can still be personal: a column of locations is facts about you.",
  },
  {
    key: "q15",
    objective: "mind.3",
    prompt: "You're 14 and want to try a chatbot for homework help. What should you check first?",
    options: [
      "Which chatbot your friends say gives the best answers",
      "The tool's age rules, and your school's and family's rules",
      "Whether it shows sources, since that makes it allowed",
      "Whether it's free, since only paid ones need a parent",
    ],
    correct_index: 1,
    explanation:
      "Many chatbots require you to be 13 or older and need a parent's or guardian's OK under 18, and schools set their own AI rules. Showing sources makes answers easier to check, but it doesn't decide whether you're allowed to use the tool.",
  },
  {
    key: "q17",
    objective: "maker.1",
    prompt: "You run your program and it shows 2, but you expected 3. What's the next debugging step?",
    options: [
      "Run it again, since the result might change",
      "Trace the steps to find where they differ from what you meant",
      "Have an AI tool rewrite it and use that version",
      "Add a step at the end that adds 1 to the total",
    ],
    correct_index: 1,
    explanation:
      "Debugging means comparing what you got with what you expected and tracing the steps to the one that's off. Running it again gives the same answer, and adding 1 at the end hides the bug instead of fixing it.",
  },
  {
    key: "q18",
    objective: "maker.2",
    prompt: "A night-light should turn on when the room gets dark. Which loop does its microcontroller run, over and over?",
    options: [
      "Design, slice, print",
      "Download, update, restart",
      "Plan, code, test, release",
      "Read the sensor, decide, act",
    ],
    correct_index: 3,
    explanation:
      "A microcontroller repeats one loop: read a sensor (here, light), decide whether it's dark, then act by switching the light. Plan, code, test, release is how the program gets made, not what the chip runs every second.",
  },
  {
    key: "q19",
    objective: "file.1",
    prompt: "Your Future File asks for a plan, not just a wish. Which one is a plan?",
    options: [
      "Learn to code in Python so I can make games someday",
      "Make a two-level Scratch game for my cousin by spring break",
      "Make a really fun game that my cousin will love",
      "Use Scratch every day until I get good at it",
    ],
    correct_index: 1,
    explanation:
      "A plan says what you'll build, who it's for, which tool and when, so you know where to start. Making a fun game for your cousin names who it's for, but not the tool or when you'll start.",
  },
  {
    key: "q20",
    objective: "file.2",
    prompt: "Maya, 15, enjoyed the inbox challenge and locking down her accounts most. Which path and first step fit her best?",
    options: [
      "Networking: map her home network",
      "AI and data: train a Teachable Machine model",
      "Robotics: join a robotics team at school",
      "Cybersecurity: look for a cyber club at school",
    ],
    correct_index: 3,
    explanation:
      "Spotting fakes and locking accounts is the vault chapter, which leads to cybersecurity, and a school cyber club is a step she can take at 15. Networking is the signal chapter: a good path, but it isn't what she enjoyed most.",
  },
];
