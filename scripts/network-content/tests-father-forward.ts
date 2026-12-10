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
//
// Version 2.1 (2026-12-09): the pre-test is unchanged, since learners have
// already taken it. Post-test questions 2, 4, 5, 6, 7, 8, 9, 11 and 12 were
// rewritten so each asks about the same sub-skill as the pre-test question on
// its objective; they keep their keys and objectives, so per-objective results
// stay comparable. In the final, q12 (now two-step sign-in on email) and q17
// (now testing code an AI wrote) were rewritten the same way, the list was
// reordered (see the note above FF_FINAL), and weak wrong answers were
// replaced with ones a learner could actually believe.
//
// Version 2.2 (2026-12-09): no learner had been measured on the pre-test yet,
// so its throwaway wrong answers were replaced with mistakes a beginner really
// makes (q2, q3, q4, q6, q7, q8, q9, q10 and q12). Keys, objectives, right
// answers and their positions are unchanged. The q3 stem was reworded so that
// memory is the only defensible answer.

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
      "It's what a new help-desk worker should expect to start at",
      "It's every worker's pay added up and divided evenly",
      "Half of help-desk workers earn more and half earn less",
      "It's the pay you can count on after a year or two",
    ],
    correct_index: 2,
    explanation:
      "A median is the middle figure: half the people in the job earn more and half earn less, including people who've done it for years. It isn't starting pay or a promise, so someone in his first year is often below it. It isn't an average either: that's all the pay added up and divided, and a few very high earners can pull it up.",
  },
  {
    key: "q3",
    objective: "tools.1",
    prompt:
      "Your daughter's laptop runs fine with only her class video open. With a document and twenty tabs open too, the whole laptop drags, even typing. Her storage is half empty. Which part is most likely struggling?",
    options: [
      "The storage, because it holds all her files",
      "The memory (RAM), because it holds what's open",
      "The Wi-Fi, because every tab uses the internet",
      "The processor, because video is too much for it",
    ],
    correct_index: 1,
    explanation:
      "Everything open right now sits in memory, so lots of tabs and apps fill it and slow the laptop down. Storage keeps files when the power is off, and hers still has room. The video plays fine by itself, so the processor and the Wi-Fi can handle it; the trouble starts only when a lot is open at once.",
  },
  {
    key: "q4",
    objective: "connected.1",
    prompt:
      "The whole house lost internet. Your phone shows full Wi-Fi bars but nothing loads, and the lights on the modem look different than usual. Where should you look first?",
    options: [
      "Your phone's settings, since it's the one that can't load",
      "The router's spot, since the signal may be too weak",
      "The Wi-Fi password, since it might have been changed",
      "The modem and the line coming into the house",
    ],
    correct_index: 3,
    explanation:
      "Full Wi-Fi bars mean the phone is reaching the router with a strong signal, so the break is further back toward the internet, and the modem's odd lights point right at it. The Wi-Fi password isn't the problem either, because the phone is already connected to the router.",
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
      "The laundromat's router keeping a copy of what you type",
    ],
    correct_index: 0,
    explanation:
      "Your bank's app and site already scramble what you send with HTTPS, so the bigger danger is being tricked onto a fake network or a fake copy of the site. Reading what you send as it travels, from the next chair or at the router, is exactly what HTTPS blocks.",
  },
  {
    key: "q7",
    objective: "protect.1",
    prompt: "All of your kids' baby pictures are only on your phone. Which setup protects them best?",
    options: [
      "Lock the phone with a long passcode so no one gets in",
      "Move them to a memory card inside the same phone",
      "Copy them into a second album on the same phone",
      "Turn on automatic backup so a copy lives in the cloud",
    ],
    correct_index: 3,
    explanation:
      "Anything that matters should live in at least two places, and a cloud backup keeps a copy off the phone. A memory card or a second album inside the same phone goes in the lake with it, so it's still only one place. A passcode keeps people out, but it doesn't make a copy.",
  },
  {
    key: "q8",
    objective: "protect.2",
    prompt:
      "The youth league's roster has the columns Name, Age, Team and Paid. The coach needs to know which kids still owe fees, oldest first. What should he do?",
    options: [
      "Sort by Age, oldest first, and read down the list",
      "Filter Paid to 'no,' then sort by Age, oldest first",
      "Filter Paid to 'no,' then sort by Name, A to Z",
      "Delete the rows for every kid who already paid",
    ],
    correct_index: 1,
    explanation:
      "Filtering keeps only the rows that match, here the kids who haven't paid, and sorting then puts them in age order. Sorting by age alone leaves the kids who paid mixed in, sorting by name puts the right kids in the wrong order, and deleting rows changes the data when he only needed a different view.",
  },
  {
    key: "q9",
    objective: "protect.3",
    prompt:
      "A text that says it's from your bank reads: 'Account locked. Sign in within 1 hour to avoid a fee,' with a link. What's the safest move?",
    options: [
      "Use the link, but sign in only if the page shows a padlock",
      "Reply STOP so they take your number off their list",
      "Open your bank's app yourself, or call the number on your card",
      "Use the link to sign in, then change your password after",
    ],
    correct_index: 2,
    explanation:
      "Pressure, a deadline and a sign-in link you didn't expect are the signs of phishing, and going to the real app or number yourself is always safe. A padlock means the connection is private, not that the site is real, and a password typed into a fake site is already stolen. Replying tells a scammer your number is live.",
  },
  {
    key: "q10",
    objective: "lead.1",
    prompt:
      "A company trained a hiring tool on ten years of its own past hires. Most of those hires came from the same few neighborhoods. What will the tool most likely do?",
    options: [
      "Pick fairly, since a computer has no opinions",
      "Pick the best people, since ten years is a lot of data",
      "Even out the neighborhoods, since it can see the gap",
      "Favor applicants who look like the past hires",
    ],
    correct_index: 3,
    explanation:
      "An AI learns the patterns in its examples, so a lopsided hiring history teaches it a lopsided pattern, which it repeats with confidence. Having no opinions doesn't make it fair, because the unfairness is in the examples it learned from. Ten years of lopsided examples is still lopsided, and the tool repeats the pattern, it doesn't correct it.",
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
      "The bill was entered wrong, since $100 counts as over $100",
      "The program missed it once and would catch it on a rerun",
    ],
    correct_index: 1,
    explanation:
      "A program follows its steps exactly, and 'over 100' doesn't include 100, so the request needed to say '100 or more.' Computers don't make one-off slips, so running it again gives the same result. That's why a person still has to say exactly what's wanted and test the result.",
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
      "A pamphlet says network technicians earn a national median of $76,220 a year (US Bureau of Labor Statistics, May 2025). What does that number mean?",
    options: [
      "It's the pay most first-year technicians are offered",
      "Half the people in the job earn more and half earn less",
      "It's halfway between the lowest and the highest pay",
      "It's what a technician earns after one certification",
    ],
    correct_index: 1,
    explanation:
      "A median is the middle figure when everyone's pay is lined up: half earn more and half earn less, including people with twenty years in the job. It isn't halfway between the lowest and highest pay, and it isn't starting pay, so first-year pay is often below it.",
  },
  {
    key: "q3",
    objective: "tools.1",
    prompt:
      "Two laptops cost the same. One has 16 GB of memory and 256 GB of storage. The other has 8 GB of memory and 512 GB of storage. Your daughter keeps lots of tabs and apps open but saves very little. Which fits her better?",
    options: [
      "The 8 GB one, since its bigger storage holds more tabs",
      "Either one, since a gigabyte is a gigabyte either way",
      "The 8 GB one, since it has more room to grow later",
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
      "Nothing in the house can load anything: not the laptop plugged into the router with a cable, and not the phones on Wi-Fi. The router is on and its lights look normal. What should you check next?",
    options: [
      "The modem: whether it's online and its cable to the router is in",
      "The laptop's network cable, since that laptop is the wired one",
      "Each phone's Wi-Fi settings, one phone at a time",
      "The Wi-Fi password, since someone may have changed it",
    ],
    correct_index: 0,
    explanation:
      "Every device is dark, wired and Wi-Fi alike, so the break is in something they all share. Work back toward the internet: past the router are the modem and the line. One laptop's cable or one phone's settings can't take down the whole house.",
  },
  {
    key: "q5",
    objective: "connected.2",
    prompt:
      "A speed test in a quiet house matches the plan you pay for. But every evening, when your daughter's laptop backs up hundreds of photos to the cloud, your video call stutters. What's the best first move?",
    options: [
      "Take the faster plan the internet company is offering",
      "Restart the router before each call you join",
      "Run the backup overnight, or turn on the router's traffic priority",
      "Buy a new laptop with a faster processor for calls",
    ],
    correct_index: 2,
    explanation:
      "The backup is a big upload that fills the line, so the call's data waits behind it. Moving the backup to overnight, or letting the router send calls first, fixes it for free. The speed test already shows you get what you pay for, and a faster plan gets filled too. A restart changes nothing while the backup keeps running.",
  },
  {
    key: "q6",
    objective: "connected.3",
    prompt:
      "At the airport on free Wi-Fi, you open a site to pay a bill, and it shows the padlock (https). What does the padlock tell you?",
    options: [
      "The site is the real company's site, not a fake",
      "What you send is scrambled on the way to the site",
      "Nobody on the Wi-Fi can see which site you're on",
      "The airport's Wi-Fi network is the real one",
    ],
    correct_index: 1,
    explanation:
      "The padlock means the trip between you and the site is scrambled, so others on the Wi-Fi can't read what you type. It doesn't prove the site or the hotspot is real, and others can still see which site you visit. That's why fake hotspots and fake sites are the bigger risks.",
  },
  {
    key: "q7",
    objective: "protect.1",
    prompt:
      "Your kids' birth certificates and your tax papers are all in one folder in the hall closet. Which setup keeps them safe from one bad day, like a fire or a flood?",
    options: [
      "Make a second paper copy and keep it in the same folder",
      "Scan them to a flash drive and keep it in the same folder",
      "Move the folder to a locked drawer in the bedroom",
      "Keep the originals at home and scans in a protected cloud folder",
    ],
    correct_index: 3,
    explanation:
      "Anything that matters lives in at least two places, and the two places can't share the same bad day. A second copy or a flash drive in the same folder burns with the originals, and a locked drawer is still one place. A cloud copy lives in another building entirely.",
  },
  {
    key: "q8",
    objective: "protect.2",
    prompt:
      "A clinic's appointment table has the columns Patient, Date, Time and Confirmed. The front desk needs today's appointments that aren't confirmed yet, earliest first. What should they do?",
    options: [
      "Sort by Time, earliest first, and read down the whole list",
      "Filter Confirmed to 'no', then sort by Patient name",
      "Filter Date to today and Confirmed to 'no', then sort by Time",
      "Delete the rows that are already confirmed, then sort",
    ],
    correct_index: 2,
    explanation:
      "Filters keep only the rows that pass every condition, here today and not confirmed, and the sort puts them in time order. Sorting alone leaves everything else mixed in, and deleting rows changes the data when they only needed a different view.",
  },
  {
    key: "q9",
    objective: "protect.3",
    prompt:
      "You're expecting a package. A text says: 'Your parcel is on hold. Pay the $1.99 redelivery fee here,' with a link. What's the safest move?",
    options: [
      "Check the delivery in the store's or shipper's own app, not the link",
      "Pay it, since $1.99 is too small an amount for a scam",
      "Tap the link just to look, without typing anything in",
      "Reply to the text and ask whether it's really from them",
    ],
    correct_index: 0,
    explanation:
      "An unexpected link plus a small fee is a common scam: the real target is your card number. Going to the app or site yourself is always safe. A tiny fee is the bait, not proof it's real, and replying tells the sender your number is live.",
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
      "Darker photos have less detail, so no app can tag them",
    ],
    correct_index: 2,
    explanation:
      "An AI learns from its examples, and when some people are left out of them, those people get worse results. The app didn't decide anything on its own, and tools trained on a fair mix of faces do much better, so the gap is in the examples.",
  },
  {
    key: "q11",
    objective: "lead.2",
    prompt:
      "A chatbot tells you a tax credit means you'll get $2,000 back this year, and it explains why clearly. What should you do before you count on that money?",
    options: [
      "Count on it, since it gave an exact dollar amount",
      "Check it on the government's tax site or with a tax preparer",
      "Ask the chatbot to show its math, then use its answer",
      "Ask a second chatbot and go with what they agree on",
    ],
    correct_index: 1,
    explanation:
      "Money answers get checked against a trusted source before you act, because a chatbot sounds just as sure when it's wrong. Showing its math, or a second chatbot agreeing, is still likely-sounding words, not a real check.",
  },
  {
    key: "q12",
    objective: "lead.3",
    prompt:
      "You ask an AI tool for a program that texts you when your bank balance falls 'below $50.' One day the balance is exactly $50 and no text comes. You wanted one. What went wrong?",
    options: [
      "The AI tool rounded the balance by mistake that day",
      "The bank's system was too slow to send the text",
      "Your phone blocked the text as possible spam",
      "The program did what 'below 50' says, which leaves out 50",
    ],
    correct_index: 3,
    explanation:
      "A program follows its steps exactly, and 'below 50' doesn't include 50, so the request needed to say '50 or less.' That's why a person has to say exactly what's wanted, then read and test what comes back, especially at the edges.",
  },
];

// The last sitting serves the 12 post-test questions plus 8 of these, picked
// by finalSitting() in lib/actions/network/learning.ts: objectives the
// post-test covers least come first, and ties go to whichever question comes
// first in this list. So this list is in two parts, each in course order.
// The first eight are the ones the sitting serves: the five objectives the
// post-test doesn't cover (start.3, tools.2, lead.4, path.1, path.2), then
// upload speed, two-step sign-in on email, and checking code an AI wrote.
// The other twelve are seen only when the final is taken on its own. Moving a
// question between the parts changes what the sitting serves.
export const FF_FINAL: SeedQuestion[] = [
  {
    key: "q3",
    objective: "start.3",
    prompt:
      "Darnell is 41, works days, and has his kids every other weekend. He's interested in IT but worried about fitting training in. What's the most practical first step?",
    options: [
      "Find training held on evenings and Saturdays, and ask about the schedule",
      "Quit his job so he can study full-time for a few months",
      "Start a weekday daytime class and ask for time off later",
      "Take the first IT job offered, whatever the hours are",
    ],
    correct_index: 0,
    explanation:
      "Forever Forward's 12-week IT program runs evenings and Saturdays, built around work and kids, and asking early lets him match it to his custody weekends. Quitting before he has an offer puts his family's income at risk, and a daytime class he can't attend is no plan at all.",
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
      "Reset the whole phone to factory settings first",
    ],
    correct_index: 1,
    explanation:
      "Other apps work and nothing is broken, so this is a software problem, and restarting, updating or reinstalling that app costs nothing. A factory reset wipes everything to fix one app, so it's a last resort, not a first step.",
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
    key: "q12",
    objective: "protect.3",
    prompt: "You have time this week to turn on two-step sign-in for only one account. Which one should come first?",
    options: [
      "Your streaming account, since the kids use it the most",
      "A shopping site, since it has your card and address saved",
      "Your email, since other accounts reset their passwords through it",
      "Your phone company account, since it carries your texts",
    ],
    correct_index: 2,
    explanation:
      "Whoever controls your email can reset the passwords on almost everything else, shopping and phone accounts included, so email gets two-step sign-in first. The others matter too, but most of them can be reset through your email anyway.",
  },
  {
    key: "q17",
    objective: "lead.3",
    prompt:
      "A coworker asks an AI tool for a script that renames the team's shared files. He tests it on a few copies first, and some of the new names come out wrong. What's the right next step?",
    options: [
      "Run it on the real files, since most names came out right",
      "Ask the AI for a new script and run it on the real files",
      "Give up on scripts and rename every file by hand",
      "Find the step that differs from what was meant, fix it, test again",
    ],
    correct_index: 3,
    explanation:
      "Testing on copies did its job: it caught the bug before it hit the real files. Now debug: compare what happened with what was meant, find the step that's wrong, fix it and test again. A new untested script carries the same risk, and 'most were right' still ruins some real files.",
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
      "A spot close to the router for a strong signal",
    ],
    correct_index: 1,
    explanation:
      "Every smart device is a small computer on your network, so it needs a password you chose and updates like any other computer. A strong signal keeps it working, but it doesn't keep it safe: a weak device is a way into the same network as everything else.",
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
      "CompTIA Security+, the usual first ask",
    ],
    correct_index: 0,
    explanation:
      "Most help-desk job posts ask for CompTIA A+, and network roles often ask for Network+. Tech+ is a first certification that shows you know the basics, so A+ is the usual next step for help desk.",
  },
  {
    key: "q20",
    objective: "path.2",
    prompt:
      "Kevin wants to start the free 12-week IT program next month. Which plan best covers what the switch will really cost him?",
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
      "Help-desk pay is projected to drop 3% by 2035",
    ],
    correct_index: 1,
    explanation:
      "The US Bureau of Labor Statistics projects the number of computer support jobs down 3% from 2025 to 2035. That's a count of jobs, not pay, and it means fewer routine roles, not the end of the work. Somebody still has to handle what automation can't.",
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
      "Restart it to clear out the memory",
    ],
    correct_index: 2,
    explanation:
      "Storage holds files when the power is off, so a full drive is a storage problem, fixed by clearing space or adding more. More memory, or a restart that clears it, helps with lots of open apps, not with room to save files.",
  },
  {
    key: "q6",
    objective: "connected.1",
    prompt: "A second monitor at your desk stays dark. The laptop is on. What's the right order to check?",
    options: [
      "Restart the laptop first, then check the power",
      "Restart the router first, then the laptop",
      "Call the help desk first, then check the power",
      "Power first, then the cable and port, then restart",
    ],
    correct_index: 3,
    explanation:
      "Techs check the power first, then the cable or connection, then restart before calling anything broken. A restart before the free checks wastes time if the monitor was just switched off, and the router has nothing to do with a monitor cable.",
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
    key: "q9",
    objective: "connected.3",
    prompt: "Your kid asks how the laptop finds the school's website when they type its name. What's the accurate answer?",
    options: [
      "The router remembers every website by heart",
      "The modem keeps a list the internet company loads",
      "A VPN looks up the address for every site",
      "DNS looks up the address that goes with the name",
    ],
    correct_index: 3,
    explanation:
      "DNS works like the contacts list on a phone: you give it a name and it finds the number, the IP address, that computers use. A VPN builds a private tunnel for your traffic, and it isn't what looks up addresses.",
  },
  {
    key: "q10",
    objective: "protect.1",
    prompt:
      "Your brother says putting family photos 'in the cloud' means they float around the internet somewhere. What's the accurate way to explain it?",
    options: [
      "They're stored inside your router at home",
      "They're on a company's servers in a data center",
      "They're stored by your internet company in its modem",
      "They're saved only on the phone that took them",
    ],
    correct_index: 1,
    explanation:
      "The cloud is someone else's computers, servers in buildings called data centers, reached over the internet. Your router and modem only carry the connection, and they don't store your files.",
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
      "How many applicants did it review last year?",
      "What examples was the app trained on?",
      "Was it built with a modern programming language?",
      "How quickly does it give each applicant an answer?",
    ],
    correct_index: 1,
    explanation:
      "An AI repeats the patterns in its training examples, so old decisions that were unfair can show up in new ones. How many it reviewed, how fast it answers or what language it's written in says nothing about whether the pattern it learned is fair.",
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
];
