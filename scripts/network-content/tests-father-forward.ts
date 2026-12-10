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
// 2026-12-07: wrong options rewritten after an expert review. Each one is now
// a real misconception or a confusable term taught in the course (memory vs
// storage, router vs modem, upload vs download, HTTPS vs VPN, filter vs
// delete, training data vs rules, median vs average), and items use the
// CompTIA Tech+ terms the course introduces. Keys and objectives unchanged.
//
// Version 2.1 (2026-12-09), on top of the 2026-12-07 tests. The pre-test is
// unchanged. Post-test q2, q4, q5, q6, q7, q8, q9, q11 and q12 now ask about
// the same sub-skill as the pre-test question on their objective (median,
// whole-house outage, a transfer crowding the line, HTTPS, two copies, filter
// then sort, phishing, checking a chatbot, 'does exactly what it says'), so
// the gain is measured like for like. They keep their keys and objectives.
// Final q12 is now the two-step sign-in question that used to be post-test
// q9, and the final was reordered (see the note above FF_FINAL). No other
// final question changed.

import type { SeedQuestion } from "./lessons";

export const FF_PRETEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "start.1",
    prompt:
      "Marcus works in IT. Most of his day he takes calls from people who can't sign in, fixes what he can over the phone, and writes good notes on the rest for the next team. Which job is that?",
    options: ["Help desk", "Network technician", "Systems and network administrator", "Data center technician"],
    correct_index: 0,
    explanation:
      "Being the first call, fixing what you can and passing the rest up with notes is help-desk work, the first rung. A systems administrator runs user accounts too, but he runs the servers and accounts behind the scenes rather than taking the first call.",
  },
  {
    key: "q2",
    objective: "start.2",
    prompt:
      "A flyer says help-desk work pays a national median of $61,860 a year (US Bureau of Labor Statistics). What does 'median' mean here?",
    options: [
      "All the pay added up, divided by the number of workers",
      "About what a new worker earns in the first year",
      "Half the people in the job earn more and half earn less",
      "The top of the pay range for help-desk work",
    ],
    correct_index: 2,
    explanation:
      "A median is the middle figure: half the people in the job earn more and half earn less, including people who have done it for years. Adding up all the pay and dividing is an average, a different measure that a few high earners can pull up.",
  },
  {
    key: "q3",
    objective: "tools.1",
    prompt:
      "A laptop slows to a crawl with thirty browser tabs open. Its storage is only half full. Which upgrade on the label would help most?",
    options: ["A bigger SSD for storage", "More memory (RAM)", "A better graphics chip (GPU)", "A faster internet plan"],
    correct_index: 1,
    explanation:
      "Open tabs sit in memory (RAM), so when memory fills up the laptop slows down, and more RAM is the fix. A bigger SSD only holds more files, and this laptop's storage still has room.",
  },
  {
    key: "q4",
    objective: "connected.1",
    prompt:
      "The whole house lost internet. Your phone shows full Wi-Fi bars but nothing loads, and the lights on the modem look different than usual. Where should you look first?",
    options: [
      "Your phone, since it's the device that can't load",
      "The router, since it's what the phone connects to",
      "The Wi-Fi password, in case someone changed it",
      "The modem and the line coming into the house",
    ],
    correct_index: 3,
    explanation:
      "Full Wi-Fi bars mean the phone is reaching the router, and nothing loads on any device, so the break is further back. The modem's odd lights point at the modem or the line. The router is a fair guess, but the phone is already connected to it.",
  },
  {
    key: "q5",
    objective: "connected.2",
    prompt:
      "Your work video call freezes every evening when your son starts a big game download. A speed test in a quiet house matches the plan you pay for. What's the best first move?",
    options: [
      "Upgrade to a plan with a higher download speed",
      "Restart the router every evening before the call",
      "Pause the download during calls, or run it overnight",
      "Ask the internet company to check the line for faults",
    ],
    correct_index: 2,
    explanation:
      "A big download takes all the room it can get, so the call's data waits behind it and latency jumps. Pausing it or running it overnight fixes that for free. A faster plan often doesn't help, because the download fills the bigger line too.",
  },
  {
    key: "q6",
    objective: "connected.3",
    prompt:
      "On the laundromat's free Wi-Fi, you open your bank's website. The address starts with https. What does HTTPS protect?",
    options: [
      "It scrambles what you send so others on the Wi-Fi can't read it",
      "It proves the site really belongs to your bank",
      "It hides which sites you visit from the Wi-Fi's owner",
      "It makes sure the Wi-Fi network itself isn't a fake",
    ],
    correct_index: 0,
    explanation:
      "HTTPS is encryption: it scrambles what you send so other people on the network mostly can't read it. A padlock or https means the connection is private, not that the site is real, and hiding which sites you visit is what a VPN does.",
  },
  {
    key: "q7",
    objective: "protect.1",
    prompt: "All of your kids' baby pictures are only on your phone. Which setup protects them best if the phone is lost?",
    options: [
      "Copy them into a second album on the same phone",
      "Move them to a memory card inside the same phone",
      "Lock the photo app with a strong passcode",
      "Turn on automatic backup so a copy lives in the cloud",
    ],
    correct_index: 3,
    explanation:
      "A backup is a second copy kept somewhere else, and a cloud backup keeps one off the phone. A second album or a memory card is still inside the same phone, so if the phone goes, every copy goes with it. A passcode keeps people out, but it doesn't make a copy.",
  },
  {
    key: "q8",
    objective: "protect.2",
    prompt:
      "The youth league's table has the columns Name, Age, Team and Paid. The coach needs a list of the kids who still owe fees, oldest first. What should he do?",
    options: [
      "Sort by Age, oldest first, then read down the list",
      "Filter Paid to 'no,' then sort by Age, oldest first",
      "Sort by Paid, then sort again by Name",
      "Delete the rows that say 'yes,' then sort by Age",
    ],
    correct_index: 1,
    explanation:
      "Filtering keeps only the rows that match, here the kids who haven't paid, and sorting then puts them in age order. Deleting the paid rows gets the same list but changes the data, when filtering would only have changed the view.",
  },
  {
    key: "q9",
    objective: "protect.3",
    prompt:
      "A text that says it's from your bank reads: 'Account locked. Sign in within 1 hour to avoid a fee,' with a link. What's the safest move?",
    options: [
      "Tap the link, but check for a padlock before signing in",
      "Call the phone number listed in the text to ask",
      "Open your bank's app yourself, or call the number on your card",
      "Reply to the text and ask whether it's really the bank",
    ],
    correct_index: 2,
    explanation:
      "Pressure, a deadline and a link you didn't ask for are signs of phishing, so go to the real app or a number you already have. A padlock only means the connection is private; a fake bank site can have one too. A number in the text goes to whoever sent it.",
  },
  {
    key: "q10",
    objective: "lead.1",
    prompt:
      "A company trained a hiring tool on ten years of its own past hires. Most of those hires came from the same few neighborhoods. What will the tool most likely do?",
    options: [
      "Pick fairly, since software has no opinions",
      "Follow the hiring rules a person wrote for it",
      "Correct the old pattern once it sees new applicants",
      "Favor applicants who look like the past hires",
    ],
    correct_index: 3,
    explanation:
      "Machine learning finds patterns in its training data, so a lopsided hiring history teaches a lopsided pattern, which is called bias. Having no opinions doesn't make it fair, because the unfairness is in the examples it learned from.",
  },
  {
    key: "q11",
    objective: "lead.2",
    prompt:
      "You ask a chatbot about a late fee in your lease, and it names a California law that it says backs you up. What should you do before you bring it up with your landlord?",
    options: [
      "Look the law up yourself in a source you trust",
      "Ask the chatbot whether it's sure, then use it",
      "Use it if the chatbot shows a link to a source",
      "Ask the same question again and see if it matches",
    ],
    correct_index: 0,
    explanation:
      "A chatbot predicts likely words, so it can name a law that doesn't exist in the same sure voice, and anything about money or the law gets checked. A source link helps only if you open it and see it says the same thing; the chatbot can misread a page.",
  },
  {
    key: "q12",
    objective: "lead.3",
    prompt:
      "You ask an AI tool for a program that flags bills 'over $100.' A bill for exactly $100 doesn't get flagged, and you wanted it flagged. What happened?",
    options: [
      "The AI tool made a one-time math slip on that bill",
      "The program did what 'over 100' says, which leaves out 100",
      "The loop stopped early and never reached that bill",
      "The amount was saved as text, so it couldn't be compared",
    ],
    correct_index: 1,
    explanation:
      "A computer does each step exactly as written, and 'over 100' doesn't include 100, so the request needed to say '100 or more.' Computers don't make one-off math slips, which is why a person still has to say exactly what's wanted and test the result.",
  },
];

export const FF_POSTTEST: SeedQuestion[] = [
  {
    key: "q1",
    objective: "start.1",
    prompt:
      "A clinic's Wi-Fi keeps dropping in one wing. The person sent to trace it link by link, through the switches, the Wi-Fi and the cables, usually has which job?",
    options: ["Help desk", "Data center technician", "Network technician", "Systems and network administrator"],
    correct_index: 2,
    explanation:
      "Keeping routers, switches, Wi-Fi and cable working is a network technician's day, the second rung. A data center technician also works with cable, but inside a data center's racks, not tracing a clinic's Wi-Fi.",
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
      "It's all the technicians' pay added up, divided by how many there are",
    ],
    correct_index: 1,
    explanation:
      "A median is the middle figure when everyone's pay is lined up: half earn more and half earn less, including people with twenty years in the job. Adding up all the pay and dividing is an average, a different measure, and a median isn't starting pay, so first-year pay is often below it.",
  },
  {
    key: "q3",
    objective: "tools.1",
    prompt:
      "Two laptops cost the same. One has 16 GB of memory and 256 GB of storage; the other has 8 GB of memory and 512 GB of storage. Your daughter keeps lots of tabs and apps open but saves very little. Which fits her better?",
    options: [
      "The 512 GB one, since more storage makes it faster",
      "Either one, since both are measured in gigabytes",
      "The 512 GB one, since an SSD holds what's open",
      "The 16 GB one, since open tabs and apps sit in memory",
    ],
    correct_index: 3,
    explanation:
      "Memory (RAM) holds what's open right now, so lots of tabs and apps need more memory, and she won't fill much storage. Memory and storage are both measured in gigabytes, but they are different parts with different jobs.",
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
      "Move the router closer to where you take your calls",
    ],
    correct_index: 2,
    explanation:
      "The backup is a big upload that fills the line, so the call's data waits behind it. Moving the backup to overnight, or letting the router send calls first, fixes it for free. The speed test already shows you get what you pay for, and a faster plan gets filled too. A restart or a closer router changes nothing while the backup keeps running.",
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
      "The padlock means HTTPS: the trip between you and the site is encrypted, so others on the Wi-Fi can't read what you type. It doesn't prove the site or the hotspot is real, and hiding which site you visit is what a VPN does. That's why fake hotspots and fake sites are the bigger risks.",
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
      "Its training data had too few darker-skinned faces",
      "The phone's camera needs a higher resolution",
      "Someone wrote a rule telling it to treat faces differently",
      "It needs a faster processor to tell faces apart",
    ],
    correct_index: 0,
    explanation:
      "An AI learns from its training data, and when some people are left out of the examples, those people get worse results. Nobody had to write a rule for that: machine learning finds patterns in examples rather than following written rules.",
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
      "The AI tool made a one-time slip that a rerun would catch",
      "The program needs more examples to learn the $50 rule",
      "The balance was saved as text, so it couldn't be compared",
      "The program did what 'below 50' says, which leaves out 50",
    ],
    correct_index: 3,
    explanation:
      "A program follows its steps exactly, and 'below 50' doesn't include 50, so the request needed to say '50 or less.' It isn't a one-time slip, and this kind of program follows written steps instead of learning from examples. That's why a person has to say exactly what's wanted, then read and test what comes back, especially at the edges.",
  },
];

// The last sitting serves the 12 post-test questions plus 8 of these, picked
// by finalSitting() in lib/actions/network/learning.ts: objectives the
// post-test covers least come first, and ties go to whichever question comes
// first in this list. So this list is in two parts, each in course order.
// The first eight are the ones the sitting serves: the five objectives the
// post-test doesn't cover (start.3, tools.2, lead.4, path.1, path.2), then
// upload speed (q8), two-step sign-in on email (q12) and finding the bug in a
// set of steps (q17). The other twelve are seen only when the final is taken
// on its own. Moving a question between the parts changes what the sitting
// serves. Keys are ids, not positions.
export const FF_FINAL: SeedQuestion[] = [
  {
    key: "q3",
    objective: "start.3",
    prompt:
      "Darnell works rotating shifts and has his kids every other weekend. He wants to try IT but worries training won't fit. What's a practical first step?",
    options: [
      "Ask for a class time that fits his shifts, and keep his job while he trains",
      "Quit his job so he can study full-time and finish sooner",
      "Wait until the kids are older and his schedule settles down",
      "Earn a four-year degree first, since IT jobs require one",
    ],
    correct_index: 0,
    explanation:
      "The organization running a class sets the time, so he can ask for one that fits his shifts and keep his income while he trains. Quitting before an offer is what people in this spot usually avoid, and many employers ask for a certification or some college for the first rung, not a four-year degree.",
  },
  {
    key: "q5",
    objective: "tools.2",
    prompt: "Which TWO problems are most likely software, where a restart, an update or a reinstall comes first?",
    options: [
      "A cracked screen, and an app that freezes",
      "A battery that won't charge, and a missing key",
      "A cracked screen, and a laptop slow for no clear reason",
      "An app that freezes, and a phone acting odd after an update",
    ],
    correct_index: 3,
    explanation:
      "A freezing app and a phone acting strange after a change are software, and restarting, updating or reinstalling costs nothing. A cracked screen, a battery that won't charge and a missing key are hardware, parts you can touch that need a repair.",
  },
  {
    key: "q8",
    objective: "connected.2",
    prompt:
      "Your speed test shows 300 Mbps download but only 10 Mbps upload. Which of these would that low upload hurt most?",
    options: [
      "A show streaming on the living room TV",
      "A big game downloading overnight",
      "Your side of a video call for work",
      "Loading the news on your phone at lunch",
    ],
    correct_index: 2,
    explanation:
      "Upload is how fast data leaves you, so your camera and voice on a call lean on it. Streaming a show and downloading a game are download, data coming to you, and this test shows download is fine.",
  },
  {
    key: "q12",
    objective: "protect.3",
    prompt:
      "You have time this week to turn on two-step sign-in for only one account. Which one should come first?",
    options: [
      "Your bank, since that's where the money is",
      "A shopping site, since your card is saved there",
      "Your email, since other accounts reset through it",
      "Your social media, since strangers can see it",
    ],
    correct_index: 2,
    explanation:
      "Whoever controls your email can reset the passwords on almost everything else, so it gets two-step sign-in first. The bank matters a lot too, but a thief with your email could reset the bank's password through it.",
  },
  {
    key: "q17",
    objective: "lead.3",
    prompt:
      "A robot vacuum's steps say: 1. Start. 2. Clean until the bin is full. 3. Go back to the dock. It keeps cleaning a clean floor and never goes back. What's the bug?",
    options: [
      "The steps never say what to do when the floor is clean",
      "The battery runs low before it can reach the dock",
      "The dock step should come before the cleaning step",
      "The loop runs too fast for the bin to fill up",
    ],
    correct_index: 0,
    explanation:
      "A computer does what the steps say, not what was meant, and these only send it back when the bin is full, so a clean floor never reaches step 3. The battery isn't in the steps at all, and the steps are where the bug is.",
  },
  {
    key: "q18",
    objective: "lead.4",
    prompt:
      "You count eleven smart devices on your Wi-Fi: cameras, a doorbell, smart plugs and the TV. What does each one need?",
    options: [
      "Nothing extra, since the Wi-Fi password covers them",
      "The password printed on the box, kept as it came",
      "Updates only when the device stops working right",
      "A password you chose, and updates turned on",
    ],
    correct_index: 3,
    explanation:
      "Every smart device is a small computer on the same Wi-Fi as your bank app, so it needs its own password you chose and its updates, which close weak spots. The Wi-Fi password keeps strangers off the network, but it doesn't protect each device's own sign-in.",
  },
  {
    key: "q19",
    objective: "path.1",
    prompt: "Which order matches the road to a first help-desk job laid out in this course?",
    options: [
      "This course, then A+, then Tech+",
      "This course, then Network+, then Tech+",
      "This course, then Tech+, then A+",
      "This course, then Tech+, then Network+",
    ],
    correct_index: 2,
    explanation:
      "Tech+ is a first certification that shows you know the basics, and most help-desk job posts ask for CompTIA A+ after it. Network+ is a real next step too, but network roles are the ones that often ask for it, not help desk.",
  },
  {
    key: "q20",
    objective: "path.2",
    prompt:
      "Kevin wants to start a free IT class next month. Which list best covers what the switch could really cost him?",
    options: [
      "Nothing to plan for, since there's no tuition to pay",
      "Time, travel, child care, any exam fee and a possible pay dip",
      "Only the exam voucher, since the class itself is free",
      "Only his hours in class, since there's no tuition",
    ],
    correct_index: 1,
    explanation:
      "Free doesn't mean it costs nothing: time, getting there, child care, the exam voucher if it isn't covered, and a possible pay dip all need a plan. The voucher is a real cost, but it's only one line of the bill.",
  },
  {
    key: "q1",
    objective: "start.1",
    prompt: "Which list puts the IT career ladder in order, from the first rung up?",
    options: [
      "Network technician, help desk, systems administrator",
      "Help desk, network technician, systems administrator",
      "Help desk, systems administrator, network technician",
      "Systems administrator, network technician, help desk",
    ],
    correct_index: 1,
    explanation:
      "Help desk is the first call when something breaks, a network technician keeps the connections working, and a systems and network administrator runs the servers, accounts and backups. Network technician is the second rung, and people usually reach it after time in support work, so it doesn't come before help desk.",
  },
  {
    key: "q2",
    objective: "start.2",
    prompt:
      "The national median for help-desk pay is $61,860 (US Bureau of Labor Statistics, May 2025). The Los Angeles average was $73,780 (same source, May 2023). Which TWO reasons say not to compare them dollar for dollar?",
    options: [
      "A median is starting pay, and they're from different years",
      "An average isn't a median, and the median is the highest pay",
      "They're the same measure, but the LA figure includes overtime",
      "An average isn't a median, and they're from different years",
    ],
    correct_index: 3,
    explanation:
      "An average adds all the pay and divides, so a few high earners pull it up, while a median is the middle figure; and the two figures are two years apart. A median isn't starting pay either: it counts people who've done the job for years.",
  },
  {
    key: "q4",
    objective: "tools.1",
    prompt: "Which part of a computer holds whatever is open right now, and empties when the power goes off?",
    options: ["Storage (SSD)", "Processor (CPU)", "Memory (RAM)", "Graphics chip (GPU)"],
    correct_index: 2,
    explanation:
      "Memory (RAM) is the short-term workspace for open apps and tabs, and it empties when the power goes off. Storage, like an SSD, is the part that keeps files with the power off; both are measured in GB, which is why people mix them up.",
  },
  {
    key: "q6",
    objective: "connected.1",
    prompt: "A second monitor at your desk stays dark. The laptop is on. In what order should you check?",
    options: [
      "A restart, then the cable, then the power",
      "Power, then the cable and port, then a restart",
      "The cable, then a software update, then the power",
      "The router, then the cable, then the power",
    ],
    correct_index: 1,
    explanation:
      "A tech checks the power first, then the cable or connection, then restarts, and only then calls something broken. Restarting first skips the quickest checks, and the router has nothing to do with a monitor cable.",
  },
  {
    key: "q7",
    objective: "connected.1",
    prompt:
      "Your daughter's tablet can't load anything, but the TV and your phone are streaming fine on the same Wi-Fi. Where is the problem most likely?",
    options: [
      "The tablet or its own connection to the Wi-Fi",
      "The router, since it shares the connection",
      "The modem, since it brings the internet in",
      "The internet company's line into the house",
    ],
    correct_index: 0,
    explanation:
      "Other devices on the same Wi-Fi work, so the router, the modem and the line are doing their jobs, and the problem is at the dark device. The router is a common guess, but if it were down, the TV and phone would drop too.",
  },
  {
    key: "q9",
    objective: "connected.3",
    prompt:
      "At a coffee shop you see two open Wi-Fi networks, both named almost the same as the shop. What's the safest move?",
    options: [
      "Join the one with the strongest signal",
      "Join either one, since your bank's site uses HTTPS",
      "Join either one, but turn on a VPN first",
      "Ask the staff for the exact name of their network",
    ],
    correct_index: 3,
    explanation:
      "A fake hotspot named like the real one is a bigger risk on free Wi-Fi, so check the real name with the staff. HTTPS and a VPN both scramble your traffic, but neither stops you from joining a fake network or typing a password into a fake site.",
  },
  {
    key: "q10",
    objective: "protect.1",
    prompt: "When your phone backs up photos 'to the cloud,' where are they actually kept?",
    options: [
      "On someone else's servers in a data center",
      "On your home router, which saves a copy",
      "On the internet itself, not on any one machine",
      "In a hidden folder in your phone's own storage",
    ],
    correct_index: 0,
    explanation:
      "The cloud is someone else's servers in a building called a data center, reached over the internet, and cloud companies keep a second copy in another building. Your router shares the connection; it doesn't store your files.",
  },
  {
    key: "q11",
    objective: "protect.2",
    prompt: "In a table, what's the difference between filtering and sorting?",
    options: [
      "Filtering deletes the rows that don't match; sorting puts rows in order",
      "Filtering hides the rows that don't match; sorting puts rows in order",
      "Filtering puts rows in order; sorting hides the rows that don't match",
      "Filtering limits who can see rows; sorting hides the oldest rows",
    ],
    correct_index: 1,
    explanation:
      "Filtering hides the rows that don't match a rule, and sorting puts the rows in order by one column; neither one changes the data. Deleting does change the data, and deciding who can see which rows is permissions, not filtering.",
  },
  {
    key: "q13",
    objective: "protect.3",
    prompt: "Which way of signing in is strongest, because a fake sign-in page has nothing to steal?",
    options: ["A passkey", "A texted code", "An authenticator app", "A long, different password"],
    correct_index: 0,
    explanation:
      "A passkey signs you in with your phone, fingerprint or face, with no password or code to type, so a fake page has nothing to take. An authenticator app is stronger than a texted code, but its code can still be typed into a fake page.",
  },
  {
    key: "q14",
    objective: "lead.1",
    prompt: "In AI, what is training data?",
    options: [
      "The rules a person writes for the AI to follow",
      "The finished program that holds the patterns",
      "What you type into a chatbot to get an answer",
      "The examples an AI learns its patterns from",
    ],
    correct_index: 3,
    explanation:
      "Training data is the examples an AI learns from, so gaps or unfair patterns in it show up as bias in what it does. Written rules are regular software, the finished program is the model, and what you type is a prompt.",
  },
  {
    key: "q15",
    objective: "lead.2",
    prompt:
      "You ask a chatbot for the right dose of a children's fever medicine. It answers clearly and confidently. What should you do?",
    options: [
      "Use it if it shows a link to a source",
      "Check it against the label or ask a pharmacist",
      "Ask it the same question again to confirm",
      "Ask it to explain its answer step by step",
    ],
    correct_index: 1,
    explanation:
      "Health answers get checked against a trusted source before you act, because a chatbot sounds just as sure when it's wrong. A source link helps only if you open it and see that it really says the same thing.",
  },
  {
    key: "q16",
    objective: "lead.2",
    prompt: "When a chatbot states something false as if it were a fact, what is that called?",
    options: ["Bias in its data", "A bug in its code", "A hallucination", "A phishing attempt"],
    correct_index: 2,
    explanation:
      "A hallucination is a false answer stated as fact, and it sounds as sure as a true one, so important answers get checked. Bias is an unfair pattern learned from training data, which is a different problem.",
  },
];
