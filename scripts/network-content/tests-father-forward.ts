// The Father Forward Project: pre-test, post-test and final exam.
// Pre and post are different questions on the same objectives, in the same
// order (post question n measures the same objective as pre question n), so
// the gain between them can be reported to funders. Each question's `key` is
// a stable id within its form (never reuse one for a different question) and
// `objective` names the chapter objective it measures (for example
// "connected.2").
//
// Version 2.0 (2026-11-30): all three forms rewritten. Every question is new,
// so the keys start fresh at q1 in each form.

import type { SeedQuestion } from "./lessons";

export const FF_PRETEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "start.1",
    prompt:
      "Your cousin works in IT. On a normal day he takes calls from people who can't sign in, sets up laptops for new hires, and passes harder problems up with notes. Which rung of the ladder is he on?",
    options: [
      "Help desk, the first call when something breaks",
      "Network technician, keeping switches and Wi-Fi up",
      "Systems administrator, running servers and backups",
      "Software developer, writing the company's own apps",
    ],
    correct_index: 0,
    explanation:
      "Taking the first call, fixing what you can and passing the rest up with good notes is help-desk work, the first rung. A network technician spends the day on routers, switches, Wi-Fi and cable, not on sign-in calls.",
  },
  {
    key: "q2",
    objective: "start.2",
    prompt:
      "A flyer says help-desk workers make $61,860 a year. The fine print says it's the national median from the US Bureau of Labor Statistics. What does that tell you?",
    options: [
      "Every new help-desk worker starts at about that pay",
      "That's the most a help-desk worker can expect to earn",
      "Half the people in the job earn more and half earn less",
      "That's what help desks in Los Angeles pay this year",
    ],
    correct_index: 2,
    explanation:
      "A median is the middle figure: half the people in the job earn more and half earn less, including people who've done it for years. It isn't starting pay, so someone in his first year is often below it.",
  },
  {
    key: "q3",
    objective: "tools.1",
    prompt:
      "Your daughter's laptop gets slow when she has her class video, a document and twenty tabs open at once. Her storage is half empty. Which part is most likely struggling?",
    options: [
      "The storage, because it holds all her files",
      "The memory (RAM), because it holds what's open",
      "The screen, because it shows all of the tabs",
      "The battery, because it powers the whole laptop",
    ],
    correct_index: 1,
    explanation:
      "Everything open right now sits in memory, so lots of tabs and apps fill it and slow the laptop down. Storage keeps files when the power is off, and hers still has room, so it isn't the problem.",
  },
  {
    key: "q4",
    objective: "connected.1",
    prompt:
      "The whole house lost internet. Your phone shows full Wi-Fi bars but nothing loads, and the lights on the modem look different than usual. Where should you look first?",
    options: [
      "Your phone's settings, since it's the one that can't load",
      "The TV, since it uses more data than anything else",
      "The Wi-Fi password, since it might have been changed",
      "The modem and the line coming into the house",
    ],
    correct_index: 3,
    explanation:
      "Full Wi-Fi bars mean the phone is reaching the router, so the break is further back toward the internet, and the modem's odd lights point right at it. Changing the Wi-Fi password wouldn't help, because the phone is already connected to the router.",
  },
  {
    key: "q5",
    objective: "connected.2",
    prompt:
      "Your work video call freezes every evening when your son starts a big game download. A speed test in a quiet house matches the plan you pay for. What's the best first move?",
    options: [
      "Upgrade to the fastest plan the company sells",
      "Buy a new laptop with a faster processor in it",
      "Pause the download during calls, or run it overnight",
      "Call the internet company to report a slow line",
    ],
    correct_index: 2,
    explanation:
      "A big download takes all the room it can, so the call's data waits behind it, and pausing or scheduling the download fixes that for free. The speed test already shows you get what you pay for, and a faster plan often gets filled by the download too.",
  },
  {
    key: "q6",
    objective: "connected.3",
    prompt: "You're at the laundromat on free Wi-Fi and want to check your bank balance. What's the bigger risk?",
    options: [
      "A fake hotspot or fake bank site that gets your password",
      "Someone nearby reading your balance as it travels the air",
      "Your phone catching a virus the moment it joins the Wi-Fi",
      "The laundromat owner seeing the photos saved on your phone",
    ],
    correct_index: 0,
    explanation:
      "Your bank's app and site already scramble what you send with HTTPS, so the bigger danger is being tricked onto a fake network or a fake copy of the site. Reading your balance as it travels is exactly what HTTPS blocks.",
  },
  {
    key: "q7",
    objective: "protect.1",
    prompt: "All of your kids' baby pictures are only on your phone. Which setup protects them best?",
    options: [
      "Keep them on the phone and buy a much stronger case",
      "Move them to a memory card inside the same phone",
      "Delete the older ones so the phone has more room",
      "Turn on automatic backup so a copy lives in the cloud",
    ],
    correct_index: 3,
    explanation:
      "Anything that matters should live in at least two places, and a cloud backup keeps a copy off the phone. A memory card inside the same phone goes in the lake with it, so it's still only one place.",
  },
  {
    key: "q8",
    objective: "protect.2",
    prompt:
      "The youth league's roster has the columns Name, Age, Team and Paid. The coach needs to know which kids still owe fees, oldest first. What should he do?",
    options: [
      "Sort by Age, oldest first, and read down the list",
      "Filter Paid to 'no,' then sort by Age, oldest first",
      "Filter Team to his own team, then sort by Name",
      "Delete the rows for every kid who already paid",
    ],
    correct_index: 1,
    explanation:
      "Filtering keeps only the rows that match, here the kids who haven't paid, and sorting then puts them in age order. Sorting by age alone leaves the kids who paid mixed in, and deleting rows changes the data when he only needed a different view.",
  },
  {
    key: "q9",
    objective: "protect.3",
    prompt:
      "A text that says it's from your bank reads: 'Account locked. Sign in within 1 hour to avoid a fee,' with a link. What's the safest move?",
    options: [
      "Tap the link quickly so the fee doesn't hit your account",
      "Reply STOP so they take your number off their list",
      "Open your bank's app yourself, or call the number on your card",
      "Forward it to the family group chat to ask if it's real",
    ],
    correct_index: 2,
    explanation:
      "Pressure, a deadline and a sign-in link you didn't expect are the signs of phishing, and going to the real app or number yourself is always safe. Replying tells a scammer your number is live, and a real problem will still be there when you check for yourself.",
  },
  {
    key: "q10",
    objective: "lead.1",
    prompt:
      "A company trained a hiring tool on ten years of its own past hires. Most of those hires came from the same few neighborhoods. What will the tool most likely do?",
    options: [
      "Pick fairly, since a computer has no opinions",
      "Ask a manager to check before it rejects anyone",
      "Favor applicants who have the newest résumés",
      "Favor applicants who look like the past hires",
    ],
    correct_index: 3,
    explanation:
      "An AI learns the patterns in its examples, so a lopsided hiring history teaches it a lopsided pattern, which it repeats with confidence. Having no opinions doesn't make it fair, because the unfairness is in the examples it learned from.",
  },
  {
    key: "q11",
    objective: "lead.2",
    prompt:
      "You ask a chatbot about a late fee in your lease, and it names a California law that it says backs you up. What should you do before you bring it up with your landlord?",
    options: [
      "Look the law up yourself in a source you trust",
      "Ask the chatbot whether it's sure, then use it",
      "Use it, since a law with a name must be real",
      "Paste in your whole lease so it can check again",
    ],
    correct_index: 0,
    explanation:
      "A chatbot predicts likely words, so it can name a law that doesn't exist or misread a real one in the same sure voice, and anything about money or the law gets checked. Asking whether it's sure only gets more likely-sounding words, not a real check.",
  },
  {
    key: "q12",
    objective: "lead.3",
    prompt:
      "You ask an AI tool for a program that flags bills 'over $100.' A bill for exactly $100 doesn't get flagged, and you wanted it flagged. What happened?",
    options: [
      "The AI tool made a one-time math mistake on that bill",
      "The program did what 'over 100' says, which leaves out 100",
      "The computer skipped that bill because it ran too fast",
      "The program needs a faster computer to check every bill",
    ],
    correct_index: 1,
    explanation:
      "A program follows its steps exactly, and 'over 100' doesn't include 100, so the request needed to say '100 or more.' Computers don't make one-off math slips, which is why a person still has to say exactly what's wanted and test the result.",
  },
];

export const FF_POSTTEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "start.1",
    prompt:
      "At a clinic, the network keeps dropping in one wing. The person sent to trace it link by link, from the switch to the Wi-Fi to the cabling, is usually in which role?",
    options: [
      "Help desk, taking the first calls about it",
      "Systems administrator, planning the servers",
      "Network technician, fixing the connections",
      "Software developer, fixing the clinic's app",
    ],
    correct_index: 2,
    explanation:
      "Tracing a network problem through switches, Wi-Fi and cable is the daily work of a network technician, the second rung. The help desk may take the first call, but it passes a building-wide network problem to the people who work on the connections.",
  },
  {
    key: "q2",
    objective: "start.2",
    prompt:
      "You read that computer support jobs are projected to go down 3% from 2025 to 2035 (US Bureau of Labor Statistics). What's the sound way to plan around that?",
    options: [
      "Aim to handle hard problems, and plan to climb past rung one",
      "Drop the idea of IT, since the jobs are all going away",
      "Ignore it, since job projections are never close to right",
      "Wait until 2035 to see whether the jobs come back again",
    ],
    correct_index: 0,
    explanation:
      "A small projected drop means fewer jobs that are only routine, so the people who handle what automation can't, and who move up the ladder, are in the stronger spot. It doesn't mean the work disappears, because somebody still has to take the hard calls.",
  },
  {
    key: "q3",
    objective: "tools.1",
    prompt:
      "Two laptops cost the same. One has 16 GB of memory and 256 GB of storage. The other has 8 GB of memory and 512 GB of storage. Your daughter keeps lots of tabs and apps open but saves very little. Which fits her better?",
    options: [
      "The 8 GB one, since 512 is the biggest number listed",
      "Either one, since a gigabyte is a gigabyte either way",
      "Whichever one the salesperson says is more popular",
      "The 16 GB one, since open tabs and apps need memory",
    ],
    correct_index: 3,
    explanation:
      "Memory holds what's open right now, so a kid with lots of tabs and apps needs more memory, and she doesn't need much storage if she saves little. Memory and storage are both measured in gigabytes, but they're different parts with different jobs.",
  },
  {
    key: "q4",
    objective: "connected.1",
    prompt:
      "Your new wireless headset won't connect to your laptop for a work call. It's charged and switched on. What should you try next, before deciding it's broken?",
    options: [
      "Buy a USB adapter made for the headset",
      "Pair it again in the laptop's Bluetooth settings",
      "Restart the router so the Wi-Fi is fresh",
      "Call your internet company to report it",
    ],
    correct_index: 1,
    explanation:
      "After checking power, the next step is the connection itself, and Bluetooth devices have to be paired before they work. Restarting the router won't help, because Bluetooth links the headset straight to the laptop and doesn't use Wi-Fi.",
  },
  {
    key: "q5",
    objective: "connected.2",
    prompt:
      "Your plan promises 300 Mbps. In the far bedroom the Wi-Fi crawls, but a speed test next to the router shows close to 300. What should you do?",
    options: [
      "Move the router somewhere higher and more central",
      "Upgrade to a faster plan the same day",
      "Call the company and complain about the speed",
      "Buy a new phone for whoever uses that bedroom",
    ],
    correct_index: 0,
    explanation:
      "The speed test shows you're getting what you pay for at the router, so walls and distance are the problem, and moving the router (or adding a mesh system) is the fix. A faster plan can't push a signal through walls any better.",
  },
  {
    key: "q6",
    objective: "connected.3",
    prompt: "Your kid asks how the laptop finds the school's website when they type its name. What's the accurate answer?",
    options: [
      "The router remembers every website by heart",
      "The modem keeps a list printed by the company",
      "A VPN looks up the address for every site",
      "DNS looks up the address that goes with the name",
    ],
    correct_index: 3,
    explanation:
      "DNS works like the contacts list on a phone: you give it a name and it finds the number, the IP address, that computers use. A VPN builds a private tunnel for your traffic, and it isn't what looks up addresses.",
  },
  {
    key: "q7",
    objective: "protect.1",
    prompt: "A storm cuts the power to the data center that holds your family's photos. What keeps the servers running?",
    options: [
      "Nothing: they shut down until the power company fixes it",
      "Generators start first, then batteries take over later",
      "Batteries carry the load at once, then generators take over",
      "The cooling system sends its own power to the servers",
    ],
    correct_index: 2,
    explanation:
      "UPS batteries are always connected, so they carry the load the instant the power fails, and generators start on their own and take over within about a minute. Generators can't start instantly, which is why the batteries come first.",
  },
  {
    key: "q8",
    objective: "protect.2",
    prompt:
      "Your kid's school app lets every parent see the whole class list, with home addresses and pickup names. What's wrong with how it's set up?",
    options: [
      "Its permissions let parents see rows that aren't theirs",
      "Its table needs more columns for each child's details",
      "Its list should be sorted by last name, not first name",
      "Its dates should be stored as text instead of as dates",
    ],
    correct_index: 0,
    explanation:
      "Permissions decide who can see or change what, and a parent should usually see only their own child's row. Sorting the list or adding columns changes how it looks, not who's allowed to look at it.",
  },
  {
    key: "q9",
    objective: "protect.3",
    prompt:
      "You have time this week to turn on two-step sign-in for only one account. Which one should come first?",
    options: [
      "Your streaming account, since the kids use it the most",
      "Your email, since other accounts reset their passwords through it",
      "A shopping site, since it has your home address saved",
      "Your game account, since it's the newest one you made",
    ],
    correct_index: 1,
    explanation:
      "Whoever controls your email can reset the passwords on almost everything else, so it gets two-step sign-in first. A shopping site matters too, but it can usually be reset through your email anyway.",
  },
  {
    key: "q10",
    objective: "lead.1",
    prompt:
      "A photo app tags faces well for some people but keeps getting darker-skinned faces wrong. What's the most likely reason?",
    options: [
      "The phone's camera needs a higher resolution",
      "The app decided on its own to treat people differently",
      "Its training examples had too few darker-skinned faces",
      "The app runs too slowly on older phones",
    ],
    correct_index: 2,
    explanation:
      "An AI learns from its examples, and when some people are left out of them, those people get worse results. The app didn't decide anything on its own, because it only repeats the patterns it was shown.",
  },
  {
    key: "q11",
    objective: "lead.2",
    prompt:
      "You're using a chatbot to help write a letter to your bank about a wrong charge. What should stay out of what you type?",
    options: [
      "The date the wrong charge showed up",
      "The amount that was charged to you",
      "The name of the store on the charge",
      "Your full account number and password",
    ],
    correct_index: 3,
    explanation:
      "What you type is sent to the company's computers, so passwords and account numbers stay out. The date, amount and store name are what the letter needs, and they don't let anyone into your account.",
  },
  {
    key: "q12",
    objective: "lead.3",
    prompt:
      "A coworker uses an AI tool to write a script that renames the team's shared files. It looks fine. What should happen before it runs on the real files?",
    options: [
      "Nothing, since code an AI writes is already tested",
      "Someone reads it and tests it on a few copies first",
      "It gets rewritten in a different programming language",
      "It runs right away and gets fixed if something breaks",
    ],
    correct_index: 1,
    explanation:
      "A person still has to read code an AI writes and test it before anyone depends on it, because it does exactly what it says, not what was meant. Running it first and fixing it later means any bug hits the real files.",
  },
];

export const FF_FINAL: SeedQuestion[] = [
  {
    key: "q1",
    objective: "start.1",
    prompt:
      "At one company, a single person runs the servers, the user accounts and the nightly backups. Which rung is that, and how do people usually get there?",
    options: [
      "Help desk, usually as a first job with no experience",
      "Network technician, usually right after one certificate",
      "Software developer, usually after learning to code",
      "Systems administrator, usually after support work or a degree",
    ],
    correct_index: 3,
    explanation:
      "Running servers, accounts and backups is the systems and network administrator rung, and the usual routes are a bachelor's degree or moving up from support roles with experience and certifications. It isn't an entry rung, which is why help desk comes first on the ladder.",
  },
  {
    key: "q2",
    objective: "start.2",
    prompt:
      "A friend says IT is pointless because 'AI is taking all the help-desk jobs.' What does the evidence in this course actually support?",
    options: [
      "Help-desk work will be gone within a few years",
      "Routine work is shrinking, but hard problems still need people",
      "Help-desk jobs are projected to grow very quickly",
      "Job projections aren't worth reading at all",
    ],
    correct_index: 1,
    explanation:
      "The US Bureau of Labor Statistics projects computer support jobs down 3% from 2025 to 2035, which means fewer routine roles, not the end of the work. Somebody still has to handle what automation can't, and moving up the ladder makes that position stronger.",
  },
  {
    key: "q3",
    objective: "start.3",
    prompt:
      "Darnell is 41, works days, and has his kids every other weekend. He's interested in IT but worried about fitting training in. What's the most practical first step?",
    options: [
      "Find training held on evenings and Saturdays, and ask about the schedule",
      "Quit his job so he can study full-time for a few months",
      "Wait until the kids are grown, since he's already too old",
      "Take the first IT job offered, whatever the hours are",
    ],
    correct_index: 0,
    explanation:
      "Training built around work and kids, held evenings or Saturdays, lets him keep his income, and asking about the schedule early lets him match it to his custody weekends. Quitting before he has an offer puts his family's income at risk for no reason.",
  },
  {
    key: "q4",
    objective: "tools.1",
    prompt:
      "Your old laptop says its storage is almost full, and it won't save any new photos. Memory use looks normal. What's the right fix?",
    options: [
      "Add more memory (RAM) to the laptop",
      "Put in a faster processor",
      "Free up or add more storage",
      "Plug in a bigger screen",
    ],
    correct_index: 2,
    explanation:
      "Storage holds files when the power is off, so a full drive is a storage problem, fixed by clearing space or adding more. More memory helps with lots of open apps, not with room to save files.",
  },
  {
    key: "q5",
    objective: "tools.2",
    prompt:
      "After a recent update, one app on your phone keeps crashing. Every other app works and nothing is cracked. What should you try first?",
    options: [
      "Replace the battery, since crashes come from batteries",
      "Restart the phone, then update or reinstall that app",
      "Buy a new phone, since this one is getting old",
      "Take it to a repair shop for a brand-new screen",
    ],
    correct_index: 1,
    explanation:
      "Other apps work and nothing is broken, so this is a software problem, and restarting, updating or reinstalling costs nothing. Replacing hardware fixes physical damage, which isn't what's going on here.",
  },
  {
    key: "q6",
    objective: "connected.1",
    prompt: "A second monitor at your desk stays dark. The laptop is on. What's the right order to check?",
    options: [
      "Buy a new monitor first, then check the cable",
      "Restart the router first, then the laptop",
      "Call the help desk first, then check the power",
      "Power first, then the cable and port, then restart",
    ],
    correct_index: 3,
    explanation:
      "Techs check the power first, then the cable or connection, then restart before calling anything broken. The router has nothing to do with a monitor cable, so restarting it won't light up the screen.",
  },
  {
    key: "q7",
    objective: "connected.1",
    prompt:
      "Your daughter's tablet can't load anything, but the TV and your phone are streaming fine on the same Wi-Fi. Where is the problem most likely?",
    options: [
      "The tablet or its own connection to the Wi-Fi",
      "The modem, since it brings the internet in",
      "The line from the internet company outside",
      "The internet company's whole network",
    ],
    correct_index: 0,
    explanation:
      "Other devices on the same Wi-Fi work, so the router, modem and line are fine, and the problem is at the dark device. Start there, and work back toward the internet only if you need to.",
  },
  {
    key: "q8",
    objective: "connected.2",
    prompt: "Your speed test shows great download speed but very low upload speed. Which of these would that hurt most?",
    options: [
      "Watching a movie on the living room TV",
      "Downloading a big game overnight",
      "Going live, or your side of a video call",
      "Reading the news on your phone at lunch",
    ],
    correct_index: 2,
    explanation:
      "Upload is how fast data leaves you, so live streams and your side of a video call lean on it. Watching and downloading use download speed, which the test shows is fine.",
  },
  {
    key: "q9",
    objective: "connected.3",
    prompt:
      "At a coffee shop you see two open Wi-Fi networks, both with almost the same name as the shop. What's the safest move?",
    options: [
      "Join the one with the strongest signal",
      "Join either one, since your bank uses https",
      "Let the phone pick whichever it likes",
      "Ask the staff which network is really theirs",
    ],
    correct_index: 3,
    explanation:
      "A fake hotspot named like the real one is one of the bigger risks on free Wi-Fi, so checking the real name with the staff is the safe move. HTTPS scrambles what you send, but it won't stop you from joining a fake network or landing on a fake site.",
  },
  {
    key: "q10",
    objective: "protect.1",
    prompt:
      "Your brother says putting family photos 'in the cloud' means they float around the internet somewhere. What's the accurate way to explain it?",
    options: [
      "They're stored inside your router at home",
      "They're on a company's servers in a data center",
      "They're kept by a satellite above your city",
      "They're saved only on the phone that took them",
    ],
    correct_index: 1,
    explanation:
      "The cloud is someone else's computers, servers in buildings called data centers, reached over the internet. Your router only shares the connection, and it doesn't store your files.",
  },
  {
    key: "q11",
    objective: "protect.2",
    prompt:
      "Your bank's app shows you only your own account, never your neighbor's, even though both are kept in the same database. What makes that happen?",
    options: [
      "Permissions that limit who can see which rows",
      "A sort that puts your account at the very top",
      "A filter you set up the first time you signed in",
      "A backup that copies only your account's rows",
    ],
    correct_index: 0,
    explanation:
      "Permissions decide who can see or change what, so the app shows only the rows that belong to you. A filter changes what you're looking at, but it isn't what stops someone from seeing rows that aren't theirs.",
  },
  {
    key: "q12",
    objective: "protect.3",
    prompt:
      "A message on a job site says you're hired, but you have to pay a 'training fee' by tonight to start. What is it most likely?",
    options: [
      "A normal first step for most new IT jobs",
      "A sign that the job is in very high demand",
      "A scam built on pressure and a request for money",
      "A background check the employer has to run",
    ],
    correct_index: 2,
    explanation:
      "Pressure plus a request for money is a classic sign of a scam, and a real employer doesn't charge you to start a job. Some jobs do run background checks, but they don't come as a fee with a deadline in a message.",
  },
  {
    key: "q13",
    objective: "protect.3",
    prompt:
      "Your mom gets a call from 'the bank' asking her to read back the code they just texted her. What should your family's rule say?",
    options: [
      "Read it if the caller already knows her name",
      "Read it if the call comes during business hours",
      "Read it only if the number looks like a local one",
      "Never read a sign-in code to anyone who asks for it",
    ],
    correct_index: 3,
    explanation:
      "A sign-in code is the second step that keeps someone with your password out, and a real bank won't call asking for it. A caller who knows her name proves nothing, because scammers often have names and numbers already.",
  },
  {
    key: "q14",
    objective: "lead.1",
    prompt:
      "A loan app turns down most applicants from one zip code. It was trained on the lender's old decisions. What's the right question to ask about it?",
    options: [
      "How fast does the app's computer run?",
      "What examples was the app trained on?",
      "Which phone was the app built for?",
      "How many people have downloaded it?",
    ],
    correct_index: 1,
    explanation:
      "An AI repeats the patterns in its training examples, so old decisions that were unfair can show up in new ones. The speed of the computer has nothing to do with whether the pattern it learned is fair.",
  },
  {
    key: "q15",
    objective: "lead.2",
    prompt:
      "You ask a chatbot for the right dose of a children's fever medicine. It answers clearly and confidently. What should you do?",
    options: [
      "Check it against the label or ask a pharmacist",
      "Use it, since it answered without hedging",
      "Ask it the same question again to confirm",
      "Use it, as long as it showed a source link",
    ],
    correct_index: 0,
    explanation:
      "Health answers get checked against a trusted source before you act, because a chatbot sounds just as sure when it's wrong. A source link helps only if you open it and see that it really says the same thing.",
  },
  {
    key: "q16",
    objective: "lead.2",
    prompt:
      "Your son used a chatbot for a history report, and it lists a book that sounds perfect. What's the best habit to teach him?",
    options: [
      "Use it, since a book with an author must exist",
      "Never use a chatbot for any schoolwork at all",
      "Look the book up to see it exists and says that",
      "Ask the chatbot to promise the book is real",
    ],
    correct_index: 2,
    explanation:
      "Chatbots can invent sources or get real ones wrong in the same confident voice, so the habit is to ask 'how do we know that's true?' and check. A ban skips the useful parts of the tool and doesn't teach him how to check.",
  },
  {
    key: "q17",
    objective: "lead.3",
    prompt:
      "A robot vacuum's steps say: 1. Start. 2. Clean until the bin is full. 3. Go back to the dock. It keeps cleaning a clean floor and never goes back. What's the bug?",
    options: [
      "The robot's battery is too weak to make it back",
      "The dock is too far from the rooms it cleans",
      "The steps are written in the wrong language",
      "The steps never say what to do when the floor is clean",
    ],
    correct_index: 3,
    explanation:
      "A computer follows the steps exactly, and these only send it back when the bin is full, so a clean floor with a half-empty bin never reaches step 3. The battery and the dock aren't in the steps at all, and the steps are where the bug is.",
  },
  {
    key: "q18",
    objective: "lead.4",
    prompt:
      "You count eleven smart devices on your Wi-Fi: cameras, a doorbell, smart plugs and the TV. What does each one need?",
    options: [
      "Its own internet plan from the provider",
      "A password you chose and updates turned on",
      "A separate router just for that one device",
      "Nothing, since they're too small to matter",
    ],
    correct_index: 1,
    explanation:
      "Every smart device is a small computer on your network, so it needs a strong password and updates like any other computer. Small doesn't mean safe, because a weak device is a way into the same network as everything else.",
  },
  {
    key: "q19",
    objective: "path.1",
    prompt:
      "You've earned CompTIA Tech+ and want a help-desk job. Most of the job posts you're reading ask for another certification. Which one is it most likely to be?",
    options: [
      "CompTIA A+, the usual help-desk ask",
      "CompTIA Network+, the usual help-desk ask",
      "A four-year degree in computer science",
      "A second, newer version of Tech+",
    ],
    correct_index: 0,
    explanation:
      "Most help-desk job posts ask for CompTIA A+, and network roles often ask for Network+. Tech+ is a first certification that shows you know the basics, so A+ is the usual next step for help desk.",
  },
  {
    key: "q20",
    objective: "path.2",
    prompt:
      "Kevin wants to start a free IT training class next month. Which plan best covers what the switch will really cost him?",
    options: [
      "Nothing to plan, since the program itself is free",
      "Quit his job now so he has more time to study",
      "Count time, travel, child care and a possible pay dip",
      "Plan only for the exam, since that's the hard part",
    ],
    correct_index: 2,
    explanation:
      "No tuition doesn't mean no cost: time, getting there, child care and a possible pay dip all need a plan. Quitting before an offer is the move people in this spot usually avoid, because it puts the family's income at risk.",
  },
];
