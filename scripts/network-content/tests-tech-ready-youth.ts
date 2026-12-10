// Tech Ready Youth: pre-test, post-test and final exam.
//
// The pre-test and post-test are twelve different questions on the same
// twelve skill objectives (chapters 2 to 6), one question each, in the same
// order. Since version 2.1, each post-test question asks about the same
// sub-skill as its pre-test question (in a new situation), so the gain
// between them can be reported to funders by objective. The two planning
// objectives (future.*, file.*) are measured in the final and in My Future
// File, not in the pre/post pair.
//
// The final covers every objective. Its order matters: see the note above
// TRY_FINAL on which eight questions the last sitting serves.
//
// Each question's `key` is a stable id within its form (never rename one) and
// `objective` names the chapter objective it measures.
//
// 2026-12-09: no learner had been measured on the pre-test yet, so its
// throwaway wrong answers were replaced with mistakes a beginner really makes
// (q1, q2, q3, q4, q6, q8, q9, q11 and q12; q10's wrong answers were only
// evened out in length). Stems, keys, objectives, right answers and their
// positions are unchanged.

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
      "Updating the phone to the newest software",
    ],
    correct_index: 1,
    explanation:
      "Storage holds your saved files, so freeing space means removing or moving files like videos. Closing apps or restarting clears memory, which is a different part with a different job, and an update doesn't remove any of your files.",
  },
  {
    key: "q2",
    objective: "machine.2",
    prompt: "Your controller works fine in every game except one, where a button keeps getting ignored. What's the most likely cause and the first fix?",
    options: [
      "A worn-out button, so replace the controller",
      "A weak battery, so charge the controller fully",
      "A bad wireless link, so pair the controller again",
      "A software glitch in that game, so update it",
    ],
    correct_index: 3,
    explanation:
      "The same hardware works in every other game, so the problem is in that one game's software, and an update or reinstall is free. A worn-out button, a weak battery or a bad link would show up in every game, not just one.",
  },
  {
    key: "q3",
    objective: "signal.1",
    prompt: "Every device at home just lost internet at once. Your phone still works on mobile data. The modem's lights look normal, but the router's lights are all off. What do you check first?",
    options: [
      "Whether the router has power and its cable is in",
      "Whether the modem's line from outside came loose",
      "Whether your provider has an outage in your area",
      "Whether each device still has the Wi-Fi password",
    ],
    correct_index: 0,
    explanation:
      "When every device goes dark and the router's lights are off, the router is the broken link, so its power and cables come first. The modem's lights look normal, so the line and the provider aren't the first suspects, and a wrong password wouldn't turn the router's lights off.",
  },
  {
    key: "q4",
    objective: "signal.2",
    prompt: "You're in an online match, and it starts lagging every time your brother starts a huge game download. What fixes the lag?",
    options: [
      "Restarting the router before your match",
      "Paying for a plan with faster download",
      "Pausing the download until the match ends",
      "Moving your console closer to the router",
    ],
    correct_index: 2,
    explanation:
      "The download fills the shared line, so your match's small messages wait in line and lag goes up; pausing it clears the line. A faster plan often doesn't help, because a big download takes everything it can get, and a restart or a stronger signal doesn't empty the line.",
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
      "Nothing, since the app's cloud will still hold it",
      "Share it to a friend's account in the same app",
      "Turn on two-step sign-in so the account stays yours",
    ],
    correct_index: 0,
    explanation:
      "If your work only lives inside one app, that company controls it, so you need your own copy somewhere else. The cloud is a company's computers, and when the app shuts down its copies can go with it, a friend's copy included. Two-step sign-in locks the account, but it doesn't make a copy.",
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
      "It will say it isn't sure, since it knows what it hasn't seen",
      "It will take longer on small dogs but still get them right",
    ],
    correct_index: 1,
    explanation:
      "AI learns patterns from its training data, so gaps in the examples become weak spots. It doesn't understand what a dog is the way you do; it only knows the examples it saw, and it sounds just as sure when it's wrong.",
  },
  {
    key: "q9",
    objective: "mind.2",
    prompt: "Your teacher's app keeps a table for your class: one row per student, with columns for name, grade and attendance. With good permissions, who sees what?",
    options: [
      "The teacher sees every row, and each student sees only their own",
      "Every student sees every row, so the class can compare",
      "Anyone with the link sees every row, so families can help",
      "Students see every row, but each can change only their own",
    ],
    correct_index: 0,
    explanation:
      "Permissions give each person only what they need: the teacher needs the whole class, and a student needs only their own row. Letting everyone see every row would expose classmates' grades, even if nobody could change them.",
  },
  {
    key: "q10",
    objective: "mind.3",
    prompt: "A chatbot gives you three facts for a history project, and one of them comes with a link to a source. What's the right move?",
    options: [
      "Use all three, since one of them came with a source link",
      "Ask the chatbot if it's sure, and use whatever it confirms",
      "Rewrite the facts in your own words so the work is yours",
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
      "The steps are in the wrong order for a playlist",
      "The app glitched, so running it again will fix it",
    ],
    correct_index: 1,
    explanation:
      "A loop repeats exactly as written, so without a rule for when to stop it keeps going, and the fix is a step that says to stop after the last song. Computers don't skip steps on their own, and running the same steps again loops the same way. The order is fine; what's missing is the stop.",
  },
  {
    key: "q12",
    objective: "maker.2",
    prompt: "You're 3D printing a phone stand with a flat ledge that sticks straight out, and the ledge keeps sagging. What fixes it?",
    options: [
      "Raising the infill so the ledge is stronger",
      "Lowering the infill so the ledge is lighter",
      "Adding supports under it, or turning the model",
      "Using thinner layers so the ledge is smoother",
    ],
    correct_index: 2,
    explanation:
      "A printer can't lay plastic on air, so anything leaning out past about 45 degrees needs supports or a better angle. Infill fills the inside and layer height changes how smooth it looks, so neither one puts anything under the ledge.",
  },
];

// Each post-test question asks about the same sub-skill as the pre-test
// question for its objective, in a new situation, so the gain between them
// means something.
export const TRY_POSTTEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "machine.1",
    prompt: "Your laptop says \"Disk almost full\" and won't install a game update. Which change actually makes room?",
    options: [
      "Closing the browser tabs you have open",
      "Adding more memory (RAM) to the laptop",
      "Uninstalling a game you don't play anymore",
      "Restarting the laptop to clear things out",
    ],
    correct_index: 2,
    explanation:
      "Storage holds installed games and saved files, so removing one frees space for the update. Closing tabs, restarting or adding RAM all deal with memory, which holds what's open right now, not what's saved.",
  },
  {
    key: "q2",
    objective: "machine.2",
    prompt: "Your phone's camera app crashes every time you open it, but video calls in another app use the camera fine. What should you try first?",
    options: [
      "Update or reinstall the camera app",
      "Have a shop replace the camera",
      "Clean the lens, then open the app again",
      "Reset the phone, erasing everything on it",
    ],
    correct_index: 0,
    explanation:
      "The camera hardware works in another app, so the problem is the camera app's software, and updating or reinstalling it is free. A full reset might work too, but it erases everything, so it comes after the simple fixes.",
  },
  {
    key: "q3",
    objective: "signal.1",
    prompt: "In the school computer lab, the six computers plugged into one switch lost internet. The other computers in the room and the Wi-Fi still work. Where do you look first?",
    options: [
      "The modem, since it brings the internet in",
      "The provider, since the service may be down",
      "Each of the six computers' settings, one by one",
      "That switch: its power and its cable toward the router",
    ],
    correct_index: 3,
    explanation:
      "Everything else still reaches the internet, so the modem and the provider are working. Start at what's broken and trace toward the internet: the first box the six dark computers share is the switch.",
  },
  {
    key: "q4",
    objective: "signal.2",
    prompt: "Your video call freezes every time your sister's console downloads a big update. Your family is about to pay for a faster plan. What should you try first?",
    options: [
      "Upgrade to the fastest plan, since speed fixes freezing",
      "Pause the download, or turn on the router's traffic priority",
      "Restart the modem every time the call freezes",
      "Move the laptop into the room with the router",
    ],
    correct_index: 1,
    explanation:
      "The download fills the shared line, so the call's small messages wait in line. Pausing it, or letting the router put the call first, fixes that on the plan you have. A faster plan often doesn't, because a big download takes everything it can get.",
  },
  {
    key: "q5",
    objective: "signal.3",
    prompt: "At the library, you want to check your game account on the free Wi-Fi. Two networks show up: \"Library_Public\" and \"Library Free WiFi\". What's your best move?",
    options: [
      "Ask staff which network is real, then open the game's own app",
      "Join the one with more bars, then turn on a VPN",
      "Join either one, since the padlock on the site keeps you safe",
      "Join the one with \"Free\" in the name, since the library is free",
    ],
    correct_index: 0,
    explanation:
      "A fake hotspot with a name that looks right is the bigger risk, so you get the real name from staff and open the real app yourself. A VPN or a padlock won't tell you whether the network or the site is fake.",
  },
  {
    key: "q6",
    objective: "vault.1",
    prompt: "You keep all your drawings in one drawing app's cloud. Your account gets locked by mistake, and support says it will take weeks. What would have kept your drawings within reach?",
    options: [
      "A longer, stronger password on the app",
      "Paying the app for more cloud storage",
      "A copy saved somewhere you control, like a drive",
      "Sharing every drawing with friends in the app",
    ],
    correct_index: 2,
    explanation:
      "If your work only lives inside one app, that company controls it, so you need your own copy somewhere else. A stronger password, more space or sharing inside the same app all leave it in the one place you just got locked out of.",
  },
  {
    key: "q7",
    objective: "vault.2",
    prompt: "A text says: \"This is your game's support team. We sent you a sign-in code by mistake. Reply with it so we can cancel the request.\" What should you do?",
    options: [
      "Reply with it, since it came from support",
      "Reply with only the first half of the code",
      "Ask them to prove they work for the game first",
      "Don't send it, and open the game's app yourself to check",
    ],
    correct_index: 3,
    explanation:
      "A sign-in code is the second lock on your account, and nobody real needs it back. Asking for proof doesn't help, because a scammer can fake that too, so you check by opening the real app yourself.",
  },
  {
    key: "q8",
    objective: "mind.1",
    prompt: "A plant-naming app was trained almost only on photos taken in bright daylight. What will most likely happen with photos taken indoors at night?",
    options: [
      "It will work just as well, since a plant looks the same",
      "It will make more mistakes, since few dark photos were in its examples",
      "It will ask you to retake each photo in daylight",
      "It will learn the dark photos on its own and fix itself",
    ],
    correct_index: 1,
    explanation:
      "AI learns patterns from its training examples, so gaps in the examples become weak spots. It doesn't learn from new photos on its own unless people add them as examples and train it again.",
  },
  {
    key: "q9",
    objective: "mind.2",
    prompt: "A team app keeps a table with one row per player: name, a parent's phone number and practice attendance. With good permissions, who sees what?",
    options: [
      "The coach sees every row; each family sees only its own",
      "Every player sees every row, so the team can stay in touch",
      "Anyone with the team link sees every row",
      "Only the app company can see any of the rows",
    ],
    correct_index: 0,
    explanation:
      "Permissions give each person only what they need: the coach needs the whole team, and a family needs only its own player's row. Letting every player or anyone with a link see every row would hand out other families' phone numbers.",
  },
  {
    key: "q10",
    objective: "mind.3",
    prompt: "A chatbot tells you a sports record was set in 2016 and shows a link to a sports site. What's the right move before it goes in your presentation?",
    options: [
      "Use it, since the link means it was checked",
      "Ask the chatbot again and use it if it matches",
      "Open the link and check the page really says that",
      "Ask a second chatbot and use it if both agree",
    ],
    correct_index: 2,
    explanation:
      "A chatbot predicts likely words and can misread or misquote a page, even when it shows a source, so you open the source and check. Asking again, or asking another chatbot, just gets more predicted words.",
  },
  {
    key: "q11",
    objective: "maker.1",
    prompt: "A robot's steps say: \"Repeat: move forward, pick up a can.\" After the last can, it keeps driving until it hits the wall. What's the bug?",
    options: [
      "The robot's motor skipped a step by mistake",
      "The repeat never says when to stop",
      "The cans are too far apart for its sensor",
      "The robot needs a faster processor",
    ],
    correct_index: 1,
    explanation:
      "A loop repeats exactly as written, so without a rule for when to stop it keeps going, and the fix is to repeat once per can or stop when there are none left. Robots don't skip steps on their own, so the bug is in the steps.",
  },
  {
    key: "q12",
    objective: "maker.2",
    prompt: "You're printing a cosplay helmet with a brim that sticks straight out, and the slicer shows the brim in red. What should you change before printing?",
    options: [
      "Raise the infill to 100% so it's stronger",
      "Use 0.1 mm layers so the brim is smoother",
      "Print it faster so the plastic sets sooner",
      "Turn supports on, or tilt the model so it leans less",
    ],
    correct_index: 3,
    explanation:
      "A printer can't lay plastic on air, so anything leaning out past about 45 degrees needs supports or a better angle. Infill and layer height change strength, smoothness and time, not whether the brim has something under it.",
  },
];

// The last sitting serves the 12 post-test questions plus 8 of these, picked
// by finalSitting() in lib/actions/network/learning.ts: the objective with the
// fewest questions so far goes first, ties in this array's order. The four
// planning questions (future.*, file.*) always come first. The next four
// served are the first four below them with different objectives, so they are
// placed deliberately: phishing and two-step sign-in (q10, one question,
// because a second vault.2 question would never be picked), filter then sort
// (q13), robot rules (q16) and upload (q7). Simulate finalSitting() against
// these arrays before reordering. Keys are stable ids, not positions.
export const TRY_FINAL: SeedQuestion[] = [
  {
    key: "q1",
    objective: "future.1",
    prompt: "A school at the end of a long rural road has no cable or fiber anywhere nearby. Which technology being built right now could get it online?",
    options: [
      "A faster router inside the school building",
      "A chatbot that works without the internet",
      "Low orbit satellite internet with a roof dish",
      "A mesh Wi-Fi system across the whole campus",
    ],
    correct_index: 2,
    explanation:
      "Low orbit satellites send data by radio to and from a dish on the roof, so they reach places cables never got to. A router or mesh Wi-Fi only shares a connection that's already there, and this school doesn't have one.",
  },
  {
    key: "q2",
    objective: "future.2",
    prompt: "Jordan is 14, loves games and wants to start building them now, with no money to spend. Which step fits best?",
    options: [
      "Make a game this week in a free tool like Scratch",
      "Sign up for Future Tech Lab this month",
      "Wait for a computer science class in college",
      "Save up for a gaming PC before starting",
    ],
    correct_index: 0,
    explanation:
      "Free browser tools like Scratch and MakeCode Arcade let you build a game now, at any age, with nothing to buy. Future Tech Lab starts at 16, so it's a step for later, and you don't need an expensive PC or a college class to begin.",
  },
  {
    key: "q10",
    objective: "vault.2",
    prompt: "A text says: \"Your game account will be deleted in 1 hour. Sign in at this link to keep it.\" What gives it away, and what would still stop a thief who tricked you into typing your password?",
    options: [
      "Its short length; a longer password with a number on the end",
      "That it came as a text; logging out of the game every night",
      "The rush and the surprise link; two-step sign-in on the account",
      "The one-hour limit alone; changing the password once a year",
    ],
    correct_index: 2,
    explanation:
      "Pressure plus a link you didn't expect are phishing signs, so you open the game's app yourself instead. Two-step sign-in needs a second thing besides the password, so a stolen password alone can't get in. Real alerts can be urgent too, so the time limit alone settles nothing.",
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
    key: "q16",
    objective: "maker.1",
    prompt: "Your robot's rules say: \"Drive forward. If the sensor sees a wall, stop.\" It stops at the wall and just sits there. What's missing?",
    options: [
      "A rule that says what to do after it stops",
      "A faster motor so it reaches the wall sooner",
      "A second distance sensor pointed forward",
      "A bump switch so it knows it touched the wall",
    ],
    correct_index: 0,
    explanation:
      "A robot does exactly what you tell it, not what you meant, so with no next step it simply waits. More sensors or a faster motor don't fix rules that never say what comes next.",
  },
  {
    key: "q7",
    objective: "signal.2",
    prompt: "You're live streaming, and viewers say your video keeps freezing. Your sister is uploading a long video at the same time. What's going on?",
    options: [
      "Your download is too slow for streaming",
      "You're splitting the upload, and it's full",
      "Your Wi-Fi signal is too weak in your room",
      "Your screen resolution is too high for the plan",
    ],
    correct_index: 1,
    explanation:
      "A live stream sends video out, which uses upload, and many plans have far less upload than download. Two big uploads at once split it, so one of them should wait.",
  },
  {
    key: "q19",
    objective: "file.1",
    prompt: "Your Future File asks for a plan, not just a wish. Which one is a plan?",
    options: [
      "Get really good at coding at some point soon",
      "Make a two-level Scratch game for my cousin by spring break",
      "Learn everything there is to know about AI this year",
      "Become the best at technology in my whole school",
    ],
    correct_index: 1,
    explanation:
      "A plan says what you'll build, who it's for, the tool and when, so you know exactly where to start. \"Get good at coding\" is a fine goal, but it doesn't tell you what to do this week.",
  },
  {
    key: "q20",
    objective: "file.2",
    prompt: "Maya, 15, enjoyed the inbox challenge and the café Wi-Fi lab most. Which path and first step fit her best?",
    options: [
      "Robotics: join a robotics team at school",
      "3D design: start a project in Tinkercad",
      "Data and AI: train a model in Teachable Machine",
      "Cybersecurity: look for a cyber club at school",
    ],
    correct_index: 3,
    explanation:
      "Spotting fakes and staying safe on shared Wi-Fi is cybersecurity thinking, and a school club is a step she can take at 15. The other steps are good ones, but they fit what other people enjoyed, not her.",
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
      "Buy new headphones, then update the laptop",
      "Check they're charged and on, check the pairing, then re-pair",
      "Restart the router, since Bluetooth runs over Wi-Fi",
      "Plug in a cable and stop using wireless",
    ],
    correct_index: 1,
    explanation:
      "Connected gear gets checked in order: power, then the connection, then a restart or a fresh pairing, before deciding it's broken. Bluetooth isn't Wi-Fi, so the router has nothing to do with it.",
  },
  {
    key: "q5",
    objective: "signal.1",
    prompt: "At home, your console on a network cable lost internet, but phones on the Wi-Fi still work. What's the most likely broken link?",
    options: [
      "The cable between the console and the router",
      "The modem, because it brings the internet in",
      "The provider, because the whole service is down",
      "The Wi-Fi, because it's slower than a cable",
    ],
    correct_index: 0,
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
    key: "q8",
    objective: "signal.3",
    prompt: "On airport Wi-Fi, you visit a site with a padlock and \"https\" in the address. What can others on the network still see?",
    options: [
      "Your password, letter by letter, as you type it",
      "Which site you visit, but not what you type",
      "Nothing at all, not even the name of the site",
      "Everything, unless you also turn on a VPN",
    ],
    correct_index: 1,
    explanation:
      "HTTPS scrambles what you send, so others on the Wi-Fi mostly can't read it, but the network can still see which sites you visit. Hiding that is what a VPN adds, and even then whoever runs the VPN can see it.",
  },
  {
    key: "q9",
    objective: "vault.1",
    prompt: "Your photos back up to the cloud. A fire destroys the data center holding them. What most likely happens to your photos?",
    options: [
      "They're gone, since each photo is stored only once",
      "They're safe only if your phone was on at the time",
      "They come back once the building's power returns",
      "They're safe, from a copy in another data center",
    ],
    correct_index: 3,
    explanation:
      "Cloud companies keep backup copies in a second data center, often in another region, so one fire or flood can't destroy both. The cloud is real servers in real buildings, which is exactly why the second copy matters.",
  },
  {
    key: "q11",
    objective: "vault.2",
    prompt: "Someone stole your email password. Which one change, made beforehand, would have stopped them from getting in?",
    options: [
      "A number added to the end of the password",
      "Logging out of your email every night",
      "Two-step sign-in turned on for your email",
      "Changing the password once a year",
    ],
    correct_index: 2,
    explanation:
      "Two-step sign-in needs a second thing besides the password, so a stolen password alone isn't enough. A number tacked onto the password still leaves just one lock, and the thief already has it.",
  },
  {
    key: "q12",
    objective: "mind.1",
    prompt: "Your feed keeps showing you videos you don't care about. Based on how it learns, what will change it most?",
    options: [
      "Skipping them and marking \"not interested\"",
      "Watching them to the end so it learns faster",
      "Turning off notifications from the app",
      "Deleting the app and installing it again",
    ],
    correct_index: 0,
    explanation:
      "A feed learns from examples of what you watch, skip and replay, so new examples retrain it. Watching unwanted videos to the end teaches it the opposite of what you want, and reinstalling doesn't erase what your account taught it.",
  },
  {
    key: "q14",
    objective: "mind.3",
    prompt: "Your teacher allows AI for brainstorming on an essay, but not for writing it. You used a chatbot to get three ideas. What's the honest move?",
    options: [
      "Have the chatbot write it, then change some of the words",
      "Don't mention AI, since you only used it for the ideas",
      "Ask your teacher about it after you turn it in",
      "Write it yourself and note that AI helped you brainstorm",
    ],
    correct_index: 3,
    explanation:
      "Your teacher's rules set the line, and crediting the help keeps you honest about what you made. Hiding the help, even for ideas, makes it look like all the work was yours, and asking after you turn it in is too late.",
  },
  {
    key: "q15",
    objective: "mind.3",
    prompt: "You're 14 and want to try a chatbot for homework help. What should you check first?",
    options: [
      "Which chatbot your friends use the most",
      "The tool's age rules and your school's and family's rules",
      "Whether it shows sources for its answers",
      "Whether it works without asking you to sign in",
    ],
    correct_index: 1,
    explanation:
      "Many chatbots require users to be 13 or older and need a parent's or guardian's permission under 18, and schools set their own AI rules. What friends use, or what the tool can do, doesn't tell you whether you're allowed to use it.",
  },
  {
    key: "q17",
    objective: "maker.1",
    prompt: "A game should give a bonus at 10 points or more. The step says: \"If the score is over 10, give the bonus.\" A player with exactly 10 gets nothing. What's the fix?",
    options: [
      "Run the game again until the bonus shows up",
      "Change \"over 10\" to \"10 or more\" in the step",
      "Add a rule: if the score is under 10, no bonus",
      "Move the bonus step to the start of the game",
    ],
    correct_index: 1,
    explanation:
      "The computer did exactly what the step said, and \"over 10\" leaves out 10, so the rule itself has to change. A rule about scores under 10 doesn't help a player with exactly 10, and running it again gives the same result.",
  },
  {
    key: "q18",
    objective: "maker.2",
    prompt: "You're building a night-light that should turn on when the room gets dark. What should its tiny computer do?",
    options: [
      "Turn the light on once, then stop the program",
      "Turn on when someone opens an app on a phone",
      "Keep reading a light sensor, decide, then act",
      "Switch the light on and off every few seconds",
    ],
    correct_index: 2,
    explanation:
      "A microcontroller runs a loop: read a sensor, make a decision, act, again and again. A program that runs once would miss the room getting dark later.",
  },
];
