// Tech Ready Youth: pre-test, post-test and final exam.
//
// The pre-test and post-test are twelve different questions on the same
// twelve skill objectives (chapters 2 to 6), one question each, in the same
// order, so the gain between them can be reported to funders. The two
// planning objectives (future.*, file.*) are measured in the final and in
// My Future File, not in the pre/post pair.
//
// The final covers every objective, with two questions for the four that
// matter most for a teen's daily life: lag (signal.2), account safety
// (vault.2), trusting and using AI (mind.3) and debugging (maker.1).
//
// Each question's `key` is a stable id within its form (never rename one) and
// `objective` names the chapter objective it measures.

import type { SeedQuestion } from "./lessons";

export const TRY_PRETEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "machine.1",
    prompt: "Your phone says \"Storage almost full\" and won't record a video. Which change actually fixes it?",
    options: [
      "Closing all the apps you have open right now",
      "Deleting old videos or moving them to the cloud",
      "Restarting the phone to clear out its memory",
      "Switching to a faster Wi-Fi connection",
    ],
    correct_index: 1,
    explanation:
      "Storage holds your saved files, so freeing space means removing or moving files like videos. Closing apps or restarting clears memory, which is a different part with a different job.",
  },
  {
    key: "q2",
    objective: "machine.2",
    prompt: "Your controller works fine in every game except one, where a button keeps getting ignored. What's the most likely cause and the first fix?",
    options: [
      "A worn-out button, so replace the controller",
      "A weak battery, so charge the controller fully",
      "A failing console, so send it in for repair",
      "A software glitch in that game, so update it",
    ],
    correct_index: 3,
    explanation:
      "The same hardware works in every other game, so the problem is in that one game's software, and an update or reinstall is free. A worn-out button would fail in every game, not just one.",
  },
  {
    key: "q3",
    objective: "signal.1",
    prompt: "Every device at home just lost internet at once. Your phone still works on mobile data. The modem's lights look normal, but the router's lights are all off. What do you check first?",
    options: [
      "Whether the router has power and its cable is in",
      "Whether your console needs a system update",
      "Whether your phone's Bluetooth is turned on",
      "Whether your plan needs a faster speed tier",
    ],
    correct_index: 0,
    explanation:
      "When every device goes dark and the router's lights are off, the router is the broken link, so its power and cables come first. A system update or a faster plan can't fix a router that isn't running.",
  },
  {
    key: "q4",
    objective: "signal.2",
    prompt: "You're in an online match, and it starts lagging every time your brother starts a huge game download. What fixes the lag?",
    options: [
      "Turning your screen brightness down",
      "Paying for a plan with faster download",
      "Pausing the download until the match ends",
      "Moving the console closer to the TV",
    ],
    correct_index: 2,
    explanation:
      "The download fills the shared line, so your match's small messages wait in line and lag goes up; pausing it clears the line. A faster plan often doesn't help, because a big download takes everything it can get.",
  },
  {
    key: "q5",
    objective: "signal.3",
    prompt: "You're on a café's free Wi-Fi and want to sign in to your school account. Which step protects you most?",
    options: [
      "Turning on a VPN, since a VPN makes every website safe",
      "Joining the network with the strongest signal bars",
      "Getting the real Wi-Fi name from staff, then typing the address",
      "Using any site with a padlock, since a padlock means it's real",
    ],
    correct_index: 2,
    explanation:
      "Fake hotspots and fake sites are the bigger risks on public Wi-Fi, so the real network name and the real address matter most. A VPN hides where you go from the network, but it won't stop you from signing in to a fake site.",
  },
  {
    key: "q6",
    objective: "vault.1",
    prompt: "You made a beat in a free app, and it only exists inside that app. The app says it's shutting down next month. What should you do?",
    options: [
      "Export a copy and save it somewhere you control",
      "Nothing, because the cloud keeps everything forever",
      "Take a screenshot of the beat's page in the app",
      "Turn on two-step sign-in for the app account",
    ],
    correct_index: 0,
    explanation:
      "If your work only lives inside one app, that company controls it, so you need your own copy somewhere else. The cloud is a company's computers, and when the app shuts down its copies can go with it.",
  },
  {
    key: "q7",
    objective: "vault.2",
    prompt: "A friend's account DMs you: \"I'm locked out, can you send me the code that just got texted to you?\" What should you do?",
    options: [
      "Send it, because the message came from your friend",
      "Send it, then change your password right after",
      "Ask the account to prove it's them with a photo",
      "Don't send it, and check with them by call or in person",
    ],
    correct_index: 3,
    explanation:
      "A sign-in code is the second lock on your account, and a stolen friend's account is a common way to ask for one. Checking another way, like a call, tells you whether it's really your friend, while a photo can be stolen too.",
  },
  {
    key: "q8",
    objective: "mind.1",
    prompt: "An app that names dog breeds was trained almost only on photos of big dogs. What will most likely happen with a photo of a small dog?",
    options: [
      "It will work just as well, since it knows what a dog is",
      "It will make more mistakes, since few small dogs were in its examples",
      "It will ask the person who built it for the right answer",
      "It will refuse to look at photos of small dogs at all",
    ],
    correct_index: 1,
    explanation:
      "AI learns patterns from its training data, so gaps in the examples become weak spots. It doesn't understand what a dog is the way you do; it only knows the examples it saw.",
  },
  {
    key: "q9",
    objective: "mind.2",
    prompt: "Your teacher's app keeps a table for your class: one row per student, with columns for name, grade and attendance. With good permissions, who sees what?",
    options: [
      "The teacher sees every row, and each student sees only their own",
      "Every student sees every row, so the class can compare",
      "Anyone with the link sees every row, so families can help",
      "Nobody sees any row, because student data can't be stored",
    ],
    correct_index: 0,
    explanation:
      "Permissions give each person only what they need: the teacher needs the whole class, and a student needs only their own row. Letting everyone see every row would expose classmates' grades.",
  },
  {
    key: "q10",
    objective: "mind.3",
    prompt: "A chatbot gives you three facts for a history project, and one of them comes with a link to a source. What's the right move?",
    options: [
      "Use all three, since one of them came with a source",
      "Ask the chatbot if it's sure, and use what it confirms",
      "Rewrite the facts in your own words so they're yours",
      "Open the source, check each fact, and follow your class's AI rules",
    ],
    correct_index: 3,
    explanation:
      "A chatbot predicts likely words and can be wrong in the same sure voice, even when it shows a source, so you open it and check. Asking it whether it's sure just gets more predicted words, not a check.",
  },
  {
    key: "q11",
    objective: "maker.1",
    prompt: "Your steps for a playlist say: \"Start at song 1. Play the song. Go to the next song. Repeat.\" After the last song, it never stops. What's the bug?",
    options: [
      "The computer skipped one of the steps by mistake",
      "The steps never say when to stop repeating",
      "The songs are saved as the wrong data type",
      "The playlist has too many songs to finish",
    ],
    correct_index: 1,
    explanation:
      "A loop repeats exactly as written, so without a rule for when to stop it keeps going, and the fix is a step that says to stop after the last song. Computers don't skip steps on their own, so the bug is in the instructions.",
  },
  {
    key: "q12",
    objective: "maker.2",
    prompt: "You're 3D printing a phone stand with a flat ledge that sticks straight out, and the ledge keeps sagging. What fixes it?",
    options: [
      "Lowering the infill so the part is lighter",
      "Using thicker layers so it prints faster",
      "Adding supports under it, or turning the model",
      "Printing it again with the same settings",
    ],
    correct_index: 2,
    explanation:
      "A printer can't lay plastic on air, so anything leaning out past about 45 degrees needs supports or a better angle. Less infill or thicker layers change strength and speed, not whether the ledge has something under it.",
  },
];

export const TRY_POSTTEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "machine.1",
    prompt: "You have 30 browser tabs, a game and a music app open, and your laptop crawls. Storage still has plenty of room. Which part is most likely the problem?",
    options: [
      "Storage, because it's where open apps run",
      "The screen, because it shows too many windows",
      "Memory, because it holds everything open right now",
      "The Wi-Fi card, because tabs use the internet",
    ],
    correct_index: 2,
    explanation:
      "Memory is the short-term workspace for whatever is open, and when it fills up the computer slows down. Storage keeps files when the power is off, and it already has room here.",
  },
  {
    key: "q2",
    objective: "machine.2",
    prompt: "Your phone's camera app crashes every time you open it, but video calls in another app use the camera fine. What should you try first?",
    options: [
      "Update or reinstall the camera app",
      "Replace the camera, since it's broken",
      "Buy a new phone with a better camera",
      "Get the screen repaired at a shop",
    ],
    correct_index: 0,
    explanation:
      "The camera hardware works in another app, so the problem is software, and updating or reinstalling is free. If the camera itself were broken, it would fail in every app.",
  },
  {
    key: "q3",
    objective: "signal.1",
    prompt: "Wi-Fi keeps dropping in the back bedroom, but every device near the router works fine. What should you try first?",
    options: [
      "Pay the provider for a faster internet plan",
      "Replace the modem with a brand new one",
      "Turn off Bluetooth on every device at home",
      "Move the router somewhere higher and more central",
    ],
    correct_index: 3,
    explanation:
      "Walls, floors and distance weaken Wi-Fi, so moving the router higher and more central helps the far room. A faster plan can't push a signal through walls, and the devices near the router already work.",
  },
  {
    key: "q4",
    objective: "signal.2",
    prompt: "Your family gets internet from a high orbit satellite. Movies stream fine, but your online matches feel delayed. Why?",
    options: [
      "The satellite can't carry game data at all",
      "The signal's long trip out and back adds delay",
      "Movies use upload, while games use download",
      "Games need a cable from the satellite to work",
    ],
    correct_index: 1,
    explanation:
      "A high orbit satellite is about 35,786 km up, so each reply takes over half a second, which you feel in a fast game. That delay barely matters for a movie, so the connection isn't broken.",
  },
  {
    key: "q5",
    objective: "signal.3",
    prompt: "On airport Wi-Fi, you visit a site with a padlock and \"https\" in the address. What can others on the network still see?",
    options: [
      "Which site you visit, but not what you type",
      "Your password, letter by letter, as you type it",
      "Nothing at all, not even the name of the site",
      "Your messages, but only if the airline wants to",
    ],
    correct_index: 0,
    explanation:
      "HTTPS scrambles what you send, so others on the Wi-Fi mostly can't read it, but the network can still see which sites you visit. Hiding that is what a VPN adds, and even then whoever runs the VPN can see it.",
  },
  {
    key: "q6",
    objective: "vault.1",
    prompt: "Your photos back up to the cloud. A fire destroys the data center holding them. What most likely happens to your photos?",
    options: [
      "They're gone, because the cloud keeps one copy",
      "They're safe only if your phone was switched on",
      "They're safe, from a copy in another data center",
      "They're safe, because cloud files are kept in the sky",
    ],
    correct_index: 2,
    explanation:
      "Cloud companies keep backup copies in a second data center, often in another region, so one fire or flood can't destroy both. The cloud is real servers in real buildings, not something floating in the sky.",
  },
  {
    key: "q7",
    objective: "vault.2",
    prompt: "You use the same password for your game account and your email. The game company gets hacked. What's the best first move?",
    options: [
      "Wait and see if anything strange happens",
      "Change both, giving each its own new password",
      "Delete the game so the hackers can't use it",
      "Change only the game password, since that leaked",
    ],
    correct_index: 1,
    explanation:
      "A reused password lets one break-in open every account that shares it, so each one needs its own new password. Changing only the game password leaves your email open to anyone holding the leaked one.",
  },
  {
    key: "q8",
    objective: "mind.1",
    prompt: "Your feed keeps showing you videos you don't care about. Based on how it learns, what will change it most?",
    options: [
      "Deleting the app and installing it again",
      "Watching those videos to the end to be polite",
      "Turning your phone off every night",
      "Skipping them and marking \"not interested\"",
    ],
    correct_index: 3,
    explanation:
      "A feed learns from examples of what you watch, skip and replay, so new examples retrain it. Watching unwanted videos to the end teaches it the opposite of what you want.",
  },
  {
    key: "q9",
    objective: "mind.2",
    prompt: "A fitness app keeps a table of your workouts: one row per day, with columns for time, distance and location. Which question matters most before you use it?",
    options: [
      "How many columns fit on your phone screen",
      "Whether it can sort by the longest distance",
      "Who can see your rows, and can you limit that",
      "Whether it uses a spreadsheet or a database",
    ],
    correct_index: 2,
    explanation:
      "A table with locations and times can show where you go and when, so who can see it is the question that protects you. Sorting and storage type change how the data is used, not who gets to see it.",
  },
  {
    key: "q10",
    objective: "mind.3",
    prompt: "Your teacher allows AI for brainstorming on an essay, but not for writing it. You used a chatbot to get three ideas. What's the honest move?",
    options: [
      "Write it yourself and note that AI helped you brainstorm",
      "Have the chatbot write it, then change some of the words",
      "Don't mention AI, since you only used it for the ideas",
      "Paste in the chatbot's ideas word for word as your own",
    ],
    correct_index: 0,
    explanation:
      "Your teacher's rules set the line, and crediting the help keeps you honest about what you made. Hiding the help, even for ideas, makes it look like all the work was yours.",
  },
  {
    key: "q11",
    objective: "maker.1",
    prompt: "A game should give a bonus at 10 points or more. The step says: \"If the score is over 10, give the bonus.\" A player with exactly 10 gets nothing. What's the fix?",
    options: [
      "Run the game again until the bonus shows up",
      "Move the bonus step to the start of the game",
      "Store the score as text instead of a number",
      "Change \"over 10\" to \"10 or more\" in the step",
    ],
    correct_index: 3,
    explanation:
      "The computer did exactly what the step said, and \"over 10\" leaves out 10, so the rule itself has to change. Running it again gives the same result, because computers don't guess what you meant.",
  },
  {
    key: "q12",
    objective: "maker.2",
    prompt: "You're printing a grip for a controller, and it will get squeezed hard. Which setting change makes it stronger?",
    options: [
      "Thinner layers, so the outside looks smoother",
      "More infill, so the inside is more solid",
      "Less infill, so the print finishes faster",
      "No supports, so it uses less plastic",
    ],
    correct_index: 1,
    explanation:
      "Infill fills the inside of a print, and more of it makes a part stronger at the cost of plastic and time. Thinner layers make the outside smoother but mostly add print time.",
  },
];

export const TRY_FINAL: SeedQuestion[] = [
  {
    key: "q1",
    objective: "future.1",
    prompt: "A school at the end of a long rural road has no cable or fiber anywhere nearby. Which technology being built right now could get it online?",
    options: [
      "A 3D printer that prints a new cable line",
      "A chatbot that answers questions offline",
      "Low orbit satellite internet with a roof dish",
      "A robot that carries a router back and forth",
    ],
    correct_index: 2,
    explanation:
      "Low orbit satellites send data by radio to and from a dish on the roof, so they reach places cables never got to. A chatbot or a robot doesn't create an internet connection where there isn't one.",
  },
  {
    key: "q2",
    objective: "future.2",
    prompt: "Jordan is 14, loves games and wants to start building them now, with no money to spend. Which step fits best?",
    options: [
      "Make a game this week in a free tool like Scratch",
      "Join Future Tech Lab this month, before turning 16",
      "Wait until college, where programming is first taught",
      "Buy a gaming PC first, since building games needs one",
    ],
    correct_index: 0,
    explanation:
      "Free browser tools like Scratch and MakeCode Arcade let you build a game now, at any age, with nothing to buy. Future Tech Lab starts at 16, so it's a step for later, and you don't need an expensive PC to begin.",
  },
  {
    key: "q3",
    objective: "machine.1",
    prompt: "Two laptops cost the same. One has 8 GB of memory and 512 GB of storage; the other has 16 GB of memory and 256 GB of storage. You keep lots of tabs and apps open but save few files. Which fits you?",
    options: [
      "The first, because 512 is the bigger number",
      "Either, because memory and storage are the same",
      "The first, because storage runs your open apps",
      "The second, because memory holds what's open",
    ],
    correct_index: 3,
    explanation:
      "Memory is the workspace for what's open right now, so more of it helps with many tabs and apps. Storage holds saved files, and you don't need much of it if you don't save many.",
  },
  {
    key: "q4",
    objective: "machine.2",
    prompt: "Your wireless headphones are paired with your laptop, but you hear nothing. In what order would a tech check things?",
    options: [
      "Buy new headphones, update the laptop, then restart",
      "Check they're charged and on, check the pairing, then re-pair",
      "Reset the router, call the provider, then restart the laptop",
      "Replace the speakers, try a cable, then pair them again",
    ],
    correct_index: 1,
    explanation:
      "Connected gear gets checked in order: power, then the connection, then a restart or a fresh pairing, before deciding it's broken. Bluetooth isn't Wi-Fi, so the router and the provider have nothing to do with it.",
  },
  {
    key: "q5",
    objective: "signal.1",
    prompt: "At home, your console on a network cable lost internet, but phones on the Wi-Fi still work. What's the most likely broken link?",
    options: [
      "The modem, because it brings the internet in",
      "The cable between the console and the router",
      "The provider, because the whole service is down",
      "The Wi-Fi, because it's slower than a cable",
    ],
    correct_index: 1,
    explanation:
      "Devices on Wi-Fi still reach the internet, so the modem, the router and the provider are all working, which leaves the console's own link. A technician traces from what's broken back toward the internet, one link at a time.",
  },
  {
    key: "q6",
    objective: "signal.2",
    prompt: "Your plan is 400 Mbps and a game update is 50 GB. Roughly how long should the download take at full speed?",
    options: ["About 2 minutes", "About 1 hour", "About 17 minutes", "About 8 hours"],
    correct_index: 2,
    explanation:
      "Divide 400 Mbps by eight to get about 50 megabytes a second, and 50,000 megabytes at that rate takes about 1,000 seconds, or 17 minutes. Forgetting to divide by eight makes it look eight times faster than it is.",
  },
  {
    key: "q7",
    objective: "signal.2",
    prompt: "You're live streaming, and viewers say your video keeps freezing. Your sister is uploading a long video at the same time. What's going on?",
    options: [
      "You're splitting the upload, and it's full",
      "Your download is too slow for streaming",
      "Your stream is going over Bluetooth",
      "Your screen resolution is too high for the plan",
    ],
    correct_index: 0,
    explanation:
      "A live stream sends video out, which uses upload, and many plans have far less upload than download. Two big uploads at once split it, so one of them should wait.",
  },
  {
    key: "q8",
    objective: "signal.3",
    prompt: "At a hotel, two Wi-Fi networks show up: \"Hotel_Guest\" and \"Hotel_Guest_Free.\" What should you do?",
    options: [
      "Pick the free one, since both belong to the hotel",
      "Pick whichever one has more signal bars",
      "Join both, then keep whichever loads faster",
      "Ask the front desk which name is the real one",
    ],
    correct_index: 3,
    explanation:
      "A fake hotspot with a name that looks right is one of the biggest public Wi-Fi risks, so you confirm the real name with staff. Signal strength and speed say nothing about who runs the network.",
  },
  {
    key: "q9",
    objective: "vault.1",
    prompt: "Your group's science project lives in one shared online doc. What's the smartest way to protect it before it's due?",
    options: [
      "Trust the cloud, since online files can't be lost",
      "Share the link with more people so it's in more places",
      "Keep it open in a browser tab so it stays saved",
      "Download a copy and keep it somewhere you control",
    ],
    correct_index: 3,
    explanation:
      "The cloud is someone else's computers, and accounts get locked and files get deleted, so a copy you control is your backup. Sharing the link doesn't make a second copy; it just lets more people edit the only one.",
  },
  {
    key: "q10",
    objective: "vault.2",
    prompt: "A text says: \"Your package can't be delivered. Pay a $1.99 fee in the next hour at this link.\" What gives it away as a scam?",
    options: [
      "It's about a package, and packages never get texts",
      "The pressure, the surprise link and the ask for money",
      "The fee is too small to come from a real company",
      "It came as a text message instead of an email",
    ],
    correct_index: 1,
    explanation:
      "Pressure, an unexpected link and a request for money are the signs of phishing, so you check by opening the real delivery app yourself. Real companies do send texts, so the channel alone tells you little.",
  },
  {
    key: "q11",
    objective: "vault.2",
    prompt: "Someone stole your email password. Which one change, made beforehand, would have stopped them from getting in?",
    options: [
      "Two-step sign-in turned on for your email",
      "A number added to the end of the password",
      "Logging out of your email every night",
      "Using the same password on more accounts",
    ],
    correct_index: 0,
    explanation:
      "Two-step sign-in needs a second thing besides the password, so a stolen password alone isn't enough. A number tacked onto the password still leaves just one lock, and the thief already has it.",
  },
  {
    key: "q12",
    objective: "mind.1",
    prompt: "A voice assistant understands your friends fine but often mishears your grandma's accent. What's the most likely reason?",
    options: [
      "Her phone's microphone is broken",
      "The assistant decided not to listen to her",
      "Few voices like hers were in its training data",
      "Accents need a faster internet plan to work",
    ],
    correct_index: 2,
    explanation:
      "An AI works best on the kinds of examples it learned from, so voices missing from its training data are harder for it. It doesn't decide to ignore anyone; it only matches patterns it has seen.",
  },
  {
    key: "q13",
    objective: "mind.2",
    prompt: "A shoe app has a table with columns for Brand, Price, Size and In stock. You want the cheapest shoe in your size that you can actually buy. What do you do?",
    options: [
      "Sort by price, lowest first, and take the top row",
      "Filter to your size, then sort by brand name",
      "Filter to your size and in stock, then sort by price",
      "Sort by size, then filter price to the lowest one",
    ],
    correct_index: 2,
    explanation:
      "Filtering removes the rows that don't fit, like the wrong size or sold out, and sorting by price then puts the cheapest of the rest on top. Sorting by price alone can leave a sold-out or wrong-size shoe at the top.",
  },
  {
    key: "q14",
    objective: "mind.3",
    prompt: "A chatbot gives you a quote for your essay and names the book it's from. What should you do before using it?",
    options: [
      "Use it, since the chatbot named the book",
      "Ask the chatbot again and use it if it matches",
      "Change a few words so it isn't a direct quote",
      "Find the quote in the book or a trusted source",
    ],
    correct_index: 3,
    explanation:
      "Chatbots predict likely words and can make up a quote that sounds right, so you confirm it in a real source. Asking twice just gets another prediction, which can repeat the same mistake.",
  },
  {
    key: "q15",
    objective: "mind.3",
    prompt: "You're 14 and want to try a chatbot for homework help. What should you check first?",
    options: [
      "Which chatbot your friends use the most",
      "The tool's age rules and your school's and family's rules",
      "Whether it can write the whole assignment for you",
      "Whether it works without asking you to sign in",
    ],
    correct_index: 1,
    explanation:
      "Many chatbots require users to be 13 or older and need a parent's or guardian's permission under 18, and schools set their own AI rules. What friends use, or what the tool can do, doesn't tell you whether you're allowed to use it.",
  },
  {
    key: "q16",
    objective: "maker.1",
    prompt: "Your robot's rules say: \"Drive forward. If the sensor sees a wall, stop.\" It stops at the wall and just sits there. What's missing?",
    options: [
      "A rule that says what to do after it stops",
      "A faster motor so it reaches the wall sooner",
      "A second sensor to see the wall more clearly",
      "A brighter light so the sensor works better",
    ],
    correct_index: 0,
    explanation:
      "A robot does exactly what you tell it, not what you meant, so with no next step it simply waits. Better hardware doesn't fix rules that never say what comes next.",
  },
  {
    key: "q17",
    objective: "maker.1",
    prompt: "You run your program and it shows 2, but you expected 3. What's the next debugging step?",
    options: [
      "Write the whole program again from scratch",
      "Trace the steps to find where they differ from what you meant",
      "Run it again and hope it shows 3 this time",
      "Switch to a different programming language",
    ],
    correct_index: 1,
    explanation:
      "Debugging means comparing what you got with what you expected and tracing the steps to the one that's off. Running it again gives the same answer, because the computer follows the same steps every time.",
  },
  {
    key: "q18",
    objective: "maker.2",
    prompt: "You're building a night-light that should turn on when the room gets dark. What should its tiny computer do?",
    options: [
      "Turn the light on once, then stop the program",
      "Turn on when someone opens an app on a phone",
      "Switch the light on and off every few seconds",
      "Keep reading a light sensor, decide, then act",
    ],
    correct_index: 3,
    explanation:
      "A microcontroller runs a loop: read a sensor, make a decision, act, again and again. A program that runs once would miss the room getting dark later.",
  },
  {
    key: "q19",
    objective: "file.1",
    prompt: "Your Future File asks for a plan, not just a wish. Which one is a plan?",
    options: [
      "Make a two-level Scratch game for my cousin by spring break",
      "Get really good at coding at some point soon",
      "Learn everything there is to know about AI this year",
      "Become the best at technology in my whole school",
    ],
    correct_index: 0,
    explanation:
      "A plan says what you'll build, who it's for, the tool and when, so you know exactly where to start. \"Get good at coding\" is a fine goal, but it doesn't tell you what to do this week.",
  },
  {
    key: "q20",
    objective: "file.2",
    prompt: "Maya, 15, enjoyed the inbox challenge and the café Wi-Fi lab most. Which path and first step fit her best?",
    options: [
      "Robotics: join Future Tech Lab right away",
      "3D design: buy a printer to practice at home",
      "Cybersecurity: look for a cyber club at school",
      "Data centers: apply for a technician job now",
    ],
    correct_index: 2,
    explanation:
      "Spotting fakes and staying safe on shared Wi-Fi is cybersecurity thinking, and a school club is a step she can take at 15. Future Tech Lab starts at 16, and buying a printer costs money she doesn't need to spend.",
  },
];
