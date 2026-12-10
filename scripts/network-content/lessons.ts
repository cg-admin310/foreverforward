// Seed content for the Learning Network's shared lesson library.
//
// These lessons are audience-neutral on purpose. They go to anyone: a father,
// a teenager, a nurse. The course around a lesson speaks to the audience; the
// lesson only teaches the idea. Voice: plain and direct, speaking to "you",
// at a grade 6 to 8 reading level, with real terms kept and defined.
//
// Every lesson body has the same shape: a hook with no heading, three to five
// teaching sections (one of them a worked example), "## Try it", and
// "## Remember this". key_points are the facts every rewritten version of a
// lesson must teach, so each one is a complete sentence the body teaches
// outright. est_minutes is body words / 150, plus 4 for the try-it and quiz.

export interface SeedQuestion {
  /** Stable id within a lesson quiz or a course test form: "q1", "q2", … */
  key?: string;
  /** Objective key (`<chapterKey>.<n>`) on course tests. Unset on lesson quizzes. */
  objective?: string;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface SeedLesson {
  key: string;
  title: string;
  topic: "computers" | "software" | "networking" | "cloud" | "ai" | "security" | "emerging" | "data";
  summary: string;
  est_minutes: number;
  body: string;
  key_points: string[];
  /** The terms this lesson introduces, each with a one-sentence plain meaning. */
  glossary?: { term: string; meaning: string }[];
  questions: SeedQuestion[];
}

export interface SeedVariant {
  lessonKey: string;
  style: string;
  lens: string;
  lens_label: string;
  body: string;
}

const FENCE = "```";

// "How Your Home Gets Online" has authored alternate versions (VARIANTS, below).
// Every version ends with the same two sections, so they live here once.
const HOME_TRY_IT = `## Try it

1. Find the router at home, the box your Wi-Fi comes from. Notice whether it sits high or low, central or off in a corner.
2. Stand next to it with a phone on Wi-Fi. Look at the Wi-Fi symbol at the top of the screen. It should be full.
3. Walk to the farthest room and close the door. The symbol will probably lose a bar or two.

No device handy? Ask whoever pays the internet bill which company the ISP is, and whether the home has one box or two.`;

const HOME_REMEMBER = `## Remember this

- The ISP sells the connection, the modem brings it into your home, and the router shares it with each device.
- Wi-Fi is handy but fades through walls and distance, and an ethernet cable is faster and steadier.
- Fix a weak room by moving the router high and central before you pay for a faster plan.
- Fiber carries data as light through glass and is usually the fastest kind of home internet.`;

export const LESSONS: SeedLesson[] = [
  /* ---------------------------------------------------------------------- */
  {
    key: "inside-a-computer",
    title: "What's Inside a Computer",
    topic: "computers",
    summary: "The parts that do most of the work in any computer, what each one is for, and how to read them on a label.",
    est_minutes: 8,
    body: `You have thirty browser tabs open, music playing, and a paper half written. The laptop slows to a crawl.

A store ad promises a fix: "8-core processor, 16 GB RAM, 512 GB SSD." Which of those numbers would actually help?

## The three parts that do most of the work

Every laptop, desktop, and phone is built around the same three parts.

| Part | Its job | When the power goes off |
| --- | --- | --- |
| **CPU** (processor) | Does the thinking | Stops |
| **Memory** (RAM) | Holds whatever is open right now | Empties |
| **Storage** | Keeps files, apps, and the system | Keeps everything |

## What the CPU and the graphics chip do

The **CPU** (central processing unit) does the computer's thinking. Every tap, click, and keystroke is a small job, and the CPU works through billions of them each second. A faster CPU finishes jobs sooner.

Today's chips have several **cores**. A core is one worker inside the CPU, and each core handles its own job at the same time. A six-core chip can work on six jobs at once.

Computers also have a graphics chip, called a **GPU**. It draws what you see on the screen, and games lean on it more than on any other part.

## Why memory and storage are not the same thing

**Memory**, also called **RAM**, is the short-term workspace. Every open tab, document, and song sits in memory so the CPU can reach it fast.

> Memory works like a kitchen counter. A bigger counter lets you work on more dishes at once without stopping to clear space.

When memory fills up, the computer slows down, because it keeps shuffling things on and off the counter. Memory also empties when the power goes off. That is why unsaved work is lost in a crash.

**Storage** keeps things when the power is off. Saving a file copies it from memory into storage. Storage comes in two kinds.

| | Hard drive (HDD) | SSD (solid-state drive) |
| --- | --- | --- |
| How it holds data | Spinning metal disks | Chips with no moving parts |
| Speed | Slower | Much faster |
| If dropped | Can break | Tougher |
| Where you find it | Older computers, big backup drives | Most new computers, all phones |

Memory and storage are both measured in gigabytes (GB), so people mix them up. They are different parts with different jobs.

## Worked example: reading a laptop label

A label says: **8-core processor, 8 GB RAM, 256 GB SSD.**

1. "8-core processor" is the CPU. It can work on eight jobs at once.
2. "8 GB RAM" is memory, the workspace for whatever is open.
3. "256 GB SSD" is storage, on the fast kind of drive.
4. Now the slow laptop with thirty tabs. Open tabs sit in memory, so more RAM is the number that helps. A bigger SSD only holds more files.

## Try it

1. On a phone, open Settings and search for "storage." You should see how many GB are used out of the total.
2. On a Windows or Mac computer, open Settings and search for "about." You should see the processor's name and the amount of memory.
3. On the same computer, search Settings for "storage." That number should be many times bigger than the memory number.

No device handy? Find the three numbers on a laptop box or a display label in a store.

## Remember this

- The CPU does the thinking, and its cores let it work on several jobs at once.
- The GPU draws the picture on the screen, which is why games depend on it.
- Memory (RAM) holds what is open right now, and it empties when the power goes off.
- Storage keeps your files with the power off, and an SSD is faster and tougher than a hard drive.
- Memory and storage are both measured in GB, but they are different parts.`,
    key_points: [
      "The CPU (processor) does the computer's thinking; a faster CPU works through jobs faster, and today's chips have several cores that each work on their own job at once.",
      "The graphics chip (GPU) draws what's on the screen and is the part games lean on most.",
      "Memory (RAM) is the short-term workspace for whatever is open right now; when it fills up the computer slows down, and it empties when the power goes off.",
      "Storage keeps files, apps, and the system when the power is off; saving copies work from memory into storage.",
      "A hard drive uses spinning disks and is slower; an SSD has no moving parts and is faster and tougher.",
      "Memory and storage are both measured in gigabytes (GB) but are different parts with different jobs, so more memory helps with many open tabs and more storage holds more files.",
    ],
    glossary: [
      { term: "CPU (processor)", meaning: "The part of a computer that does the thinking, working through every tap and click." },
      { term: "Core", meaning: "One worker inside the CPU that can handle its own job while the other cores handle theirs." },
      { term: "GPU", meaning: "The graphics chip that draws what you see on the screen." },
      { term: "Memory (RAM)", meaning: "The short-term workspace that holds whatever is open right now and empties when the power goes off." },
      { term: "Storage", meaning: "The part that keeps your files and apps even when the power is off." },
      { term: "Hard drive (HDD)", meaning: "An older kind of storage that keeps data on spinning metal disks." },
      { term: "SSD", meaning: "A newer kind of storage with no moving parts, which makes it faster and tougher than a hard drive." },
      { term: "Gigabyte (GB)", meaning: "The unit used to measure how much memory or storage a device has." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "Your laptop slows down badly with thirty browser tabs open, and speeds up when you close most of them. Which part is running short?",
        options: [
          "Storage, because the drive is nearly full",
          "Memory, because every open tab sits in it",
          "The GPU, because each tab is drawn on screen",
          "The CPU, because each tab needs its own core",
        ],
        correct_index: 1,
        explanation: "Everything that is open sits in memory, so closing tabs frees the workspace and the speed comes back. Storage is tempting because it is also measured in GB, but open tabs do not use up the space where saved files live.",
      },
      {
        key: "q2",
        prompt: "The power cuts out while you are writing a paper you never saved. After the restart, the paper is gone, but last week's saved essays are fine. Why?",
        options: [
          "The crash damaged the newest file on the drive",
          "The CPU cleared its unfinished jobs on restart",
          "Storage only keeps files that are a day old",
          "The paper was only in memory, which emptied",
        ],
        correct_index: 3,
        explanation: "Unsaved work lives only in memory, and memory empties when the power goes off, while saved files sit safely in storage. The drive was not damaged, because the paper was never copied onto it in the first place.",
      },
      {
        key: "q3",
        prompt: "Two laptops cost the same. Laptop A has 16 GB RAM and a 256 GB SSD. Laptop B has 8 GB RAM and a 1,000 GB hard drive. You keep many apps open and save very few files. Which fits you?",
        options: [
          "A, for more memory and a faster drive",
          "B, because a bigger drive runs apps faster",
          "B, because 1,000 GB beats 16 GB and 256 GB",
          "A, because open apps run from its 256 GB",
        ],
        correct_index: 0,
        explanation: "Open apps sit in memory, so 16 GB of RAM helps most, and an SSD loads things faster than a spinning hard drive. Laptop B's large drive only adds room for saved files, which this person does not need.",
      },
      {
        key: "q4",
        prompt: "A friend says, \"My phone has 128 GB, so it has plenty of memory to keep lots of apps open.\" What did your friend mix up?",
        options: [
          "Nothing, because 128 GB of memory is normal",
          "GB measures speed, so this is about the CPU",
          "128 GB is storage for files, not memory",
          "Phones keep open apps in the GPU instead",
        ],
        correct_index: 2,
        explanation: "The big GB number on a phone is storage, which keeps files and apps with the power off. It sounds like memory because both are measured in GB, but memory is a separate part that holds what is open right now.",
      },
      {
        key: "q5",
        prompt: "A new game looks choppy on your computer, but web pages and documents run fine. Which part is the game most likely pushing too hard?",
        options: [
          "Storage, which keeps the game's files",
          "The GPU, which draws what is on the screen",
          "Memory, which empties when the power is off",
          "The SSD, which has no moving parts inside",
        ],
        correct_index: 1,
        explanation: "The GPU draws every picture the game puts on the screen, and games lean on it more than on any other part. Storage is tempting because games are big files, but storage decides how much you can keep, not how smoothly the picture moves.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "hardware-and-software",
    title: "Hardware and Software",
    topic: "software",
    summary: "The part of a device you can touch, the instructions that run it, and how to tell which one has gone wrong.",
    est_minutes: 8,
    body: `Your phone asks to install an update. You tap "Remind me later," the same as yesterday. Meanwhile one app keeps freezing, and you wonder if the phone is wearing out.

Is something in the phone broken, or do the instructions running on it need fixing?

## The two halves of every device

**Hardware** is the part you can touch: the screen, the keyboard, the battery, the chips inside. **Software** is the set of instructions that tells the hardware what to do. You cannot hold software, but hardware does nothing without it.

| | Hardware | Software |
| --- | --- | --- |
| What it is | Parts you can touch | Instructions the parts follow |
| Examples | Screen, battery, keyboard | Operating system, apps |
| A typical problem | Cracked screen, battery that will not charge | App that freezes, phone acting strange after a change |
| Usual fix | Repair or replace the part | Restart, update, or reinstall |
| What the fix costs | Often money | Often nothing |

## What the operating system and apps do

The most important software on a device is the **operating system**, or OS. It starts when you press the power button. It runs the screen, the keyboard, and the Wi-Fi, and it lets other programs take turns using the hardware.

You know some by name: Windows on most PCs, macOS on Apple computers, iOS on iPhones, Android on most other phones, and ChromeOS on Chromebooks.

An **app** (also called a program) is software built for one kind of job, like a web browser, a camera, or a game. Apps are written for a specific operating system. That is why an iPhone app will not install on an Android phone unless the company made a version for both.

## Why updates keep showing up

Software is never really finished. Companies keep finding mistakes, called **bugs**, and weak spots that criminals could use to break in. An **update** is a new version that fixes those problems and sometimes adds features.

Stolen passwords and fake messages are the most common ways criminals get in. Out-of-date software is another common one, because it has weak spots that an update already fixed. Turning on automatic updates is one of the easiest ways to keep a device safe.

## Worked example: the camera app that shows a black screen

1. Ask what changed. The phone was not dropped and did not get wet, so nothing points to hardware yet.
2. Test the same hardware in a different app. Open a video-call app. The camera works there, so the camera itself is fine. The problem is in the first app, which makes it a software problem.
3. Close the app fully and open it again. If it is still black, restart the phone.
4. If it is still black, update the app. If that fails, delete it and install it again.

If the camera had been black in every app, that would point to hardware and a repair.

## Try it

1. On a phone or computer, open Settings and search for "update."
2. You should see the name of your operating system with a version number after it.
3. On the same screen, look for an update that is waiting and for a switch marked automatic updates. If the device is yours, turn that switch on.

No device handy? Ask someone which operating system their phone runs, and when it last updated.

## Remember this

- Hardware is what you can touch, and software is the instructions that run it.
- The operating system manages the whole device and lets apps take turns using the hardware.
- An app is built for one kind of job and for one operating system.
- Updates fix bugs and close weak spots, so turn on automatic updates.
- A hardware problem needs a repair, but a software problem often clears with a restart, an update, or a reinstall.`,
    key_points: [
      "Hardware is the physical part of a device you can touch; software is the instructions that tell the hardware what to do.",
      "The operating system (Windows, macOS, iOS, Android, ChromeOS) is the software that starts with the device, manages it, and lets apps take turns using the hardware.",
      "An app is software built for one kind of job and written for a specific operating system.",
      "Updates fix bugs and close security weak spots, so turning on automatic updates is one of the easiest ways to keep a device safe.",
      "Hardware problems need repair or replacement; software problems can often be fixed for free by restarting, updating, or reinstalling.",
      "To tell which kind of problem you have, test the same hardware in a different app: if it works there, the problem is software.",
    ],
    glossary: [
      { term: "Hardware", meaning: "The parts of a device you can touch, like the screen, the battery, and the chips inside." },
      { term: "Software", meaning: "The instructions that tell a device's hardware what to do." },
      { term: "Operating system (OS)", meaning: "The main software that starts with the device, manages it, and lets apps run." },
      { term: "App", meaning: "Software built to do one kind of job, like a browser, a camera, or a game." },
      { term: "Bug", meaning: "A mistake in software that makes it act in a way nobody intended." },
      { term: "Update", meaning: "A new version of software that fixes bugs, closes weak spots, and sometimes adds features." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "A laptop's speaker is silent in every app, even after a restart and an update. Headphones plugged into the same laptop work fine. What does this point to?",
        options: [
          "A bug in the operating system",
          "An app that needs reinstalling",
          "A hardware fault in the speaker",
          "An update that has not finished",
        ],
        correct_index: 2,
        explanation: "The speaker fails in every app and survives a restart and an update, which are the fixes that clear software problems, so the part itself is the likely fault. An operating system bug is tempting, but a bug would usually clear with the update, and sound still reaches the headphones.",
      },
      {
        key: "q2",
        prompt: "A video app freezes every time you open it. Your other apps work normally, and the phone has not been dropped. What should you try first?",
        options: [
          "Restart the phone, then update the app",
          "Take the phone in for a new screen",
          "Erase the phone and set it up again",
          "Stop installing updates for a while",
        ],
        correct_index: 0,
        explanation: "Only one app is failing and nothing physical happened, so this is a software problem, and a restart or an app update often clears it for free. Erasing the phone is also a software fix, but it wipes everything and is not where you start.",
      },
      {
        key: "q3",
        prompt: "You see a great app on a friend's iPhone, but it does not appear in the app store on your Android phone. What is the most likely reason?",
        options: [
          "Your phone's storage is too full to show it",
          "Your phone's hardware is too old for it",
          "The app needs an update before it appears",
          "The app was made for iOS and not for Android",
        ],
        correct_index: 3,
        explanation: "Apps are written for a specific operating system, so an app made only for iOS will not install on Android unless the company builds a second version. Old hardware is tempting, but the app is missing because it was never made for your system, not because your phone is too slow.",
      },
      {
        key: "q4",
        prompt: "Your laptop has asked to restart for an update for three weeks, and you keep putting it off. What is the real cost of waiting?",
        options: [
          "Saved files slowly disappear from storage",
          "Weak spots the update fixes stay open",
          "The hardware wears out faster than normal",
          "Apps stop opening after thirty days",
        ],
        correct_index: 1,
        explanation: "An update closes weak spots that criminals already know how to use, so every week of waiting leaves them open. Your saved files are not harmed by waiting, because the risk is a break-in and not lost data.",
      },
      {
        key: "q5",
        prompt: "You press the power button on a tablet. The screen lights up, the Wi-Fi connects, and your apps are ready to open. Which software did that work?",
        options: [
          "The built-in web browser",
          "The newest app you installed",
          "The operating system",
          "The latest security update",
        ],
        correct_index: 2,
        explanation: "The operating system starts when you press power, runs the screen and the Wi-Fi, and lets apps use the hardware. The browser is tempting because you use it so much, but it is one app that the operating system runs.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "screens-printers-peripherals",
    title: "Screens, Printers, and Everything You Plug In",
    topic: "computers",
    summary: "How a computer shows you things, takes your input, and connects to the gear around it.",
    est_minutes: 8,
    body: `It is the night before a form is due. You press Print. The printer sits there, silent, and the computer says the job is "waiting."

How does a computer connect to the gear around it, and what do you check when a connection fails?

## How a screen makes a picture

The **display** (the screen or monitor) shows the computer's work. Its picture is made of tiny dots called **pixels**. **Resolution** is the number of pixels, written as how many across by how many down. More pixels on the same size screen means a sharper picture.

| Name | Pixels across and down | Total pixels |
| --- | --- | --- |
| Full HD (1080p) | 1,920 × 1,080 | About 2 million |
| 4K | 3,840 × 2,160 | About 8 million |

So 4K has four times as many pixels as Full HD.

## What counts as input and output

A **peripheral** is any device you add to a computer to give it a new ability.

| Direction | What it does | Examples |
| --- | --- | --- |
| Input | Sends information into the computer | Keyboard, mouse, microphone, webcam |
| Output | Brings information out | Printer, speakers, headphones, second monitor |
| Both | Does each at once | Touchscreen, headset with a mic |

A printer is output. The computer lays out the page, and the printer's only job is to put it on paper.

## What each connection carries

A **port** is a socket where a cable plugs in. Its shape tells you what fits.

| Port | How to spot it | What it carries |
| --- | --- | --- |
| USB-A | Flat rectangle | Data and power |
| USB-C | Small oval that plugs in either way up | Data and power |
| HDMI | Wide, with two slanted corners | Picture and sound, to a TV or monitor |
| Headphone jack | Small round hole | Sound |

**USB** carries data and power together. That is why one cable can charge a phone and move photos off it.

**Bluetooth** links nearby devices without a cable, across about one room. Earbuds, speakers, mice, and keyboards use it. Two devices must be introduced once before they can connect, which is called **pairing**.

Bluetooth is not Wi-Fi. Wi-Fi gets a device onto the internet. Bluetooth only links two nearby devices to each other.

## Worked example: the printer that will not print

1. Check the printer itself. Make sure it is on, with paper in the tray and no warning light.
2. Check the connection. With a USB cable, push both ends in firmly, or try another port. With a wireless printer, make sure the printer and the computer are on the same Wi-Fi network.
3. Turn the printer off and on, then print again.
4. Open the list of jobs waiting to print. One stuck job blocks every job behind it. Cancel it and try again.

The same order works for any gear: power first, then the connection, then a restart. For Bluetooth gear, pair it again.

## Try it

1. Pick up a laptop, or look at the back of a TV or game console. Name each port by its shape, using the table above.
2. On a phone, open Settings and tap Bluetooth. You should see a list of devices the phone has paired with.
3. On a Windows computer or Chromebook, open Settings and search for "display." You should see the resolution as two numbers, such as 1920 × 1080.

No device handy? Look at the ports on a display laptop in a store, or read the resolution printed on a TV box.

## Remember this

- A screen's picture is made of pixels, and more pixels means a sharper picture.
- A peripheral adds an ability to a computer: input, output, or both.
- USB carries data and power, and HDMI carries picture and sound.
- Bluetooth links nearby devices without a cable once you pair them, and it does not get you on the internet.
- When gear stops working, check the power, then the connection, then restart it.`,
    key_points: [
      "The display shows the computer's work; resolution is the number of pixels, and more pixels on the same size screen means a sharper picture.",
      "4K (3,840 × 2,160 pixels) has four times as many pixels as Full HD (1,920 × 1,080 pixels).",
      "A peripheral is a device added to a computer for input (keyboard, mouse, microphone), output (printer, speakers), or both (touchscreen, headset with a mic).",
      "A port is a socket where a cable plugs in; USB carries both data and power, USB-C is the small oval that plugs in either way up, and HDMI carries picture and sound.",
      "Bluetooth connects nearby devices without a cable, and they must be paired first.",
      "Bluetooth links devices to each other; it is not Wi-Fi and does not provide internet.",
      "When connected gear stops working, check the power, then the cable or wireless connection, then restart it or pair it again, before deciding it is broken.",
    ],
    glossary: [
      { term: "Pixel", meaning: "One of the tiny dots that make up the picture on a screen." },
      { term: "Resolution", meaning: "The number of pixels on a screen, written as how many across by how many down." },
      { term: "Peripheral", meaning: "A device you add to a computer to give it a new ability, like a keyboard or a printer." },
      { term: "Port", meaning: "A socket on a device where a cable plugs in." },
      { term: "USB", meaning: "A common kind of port and cable that carries both data and power." },
      { term: "HDMI", meaning: "A port and cable that carries picture and sound to a TV or monitor." },
      { term: "Bluetooth", meaning: "A way to link two nearby devices without a cable, like earbuds and a phone." },
      { term: "Pairing", meaning: "Introducing two Bluetooth devices to each other so they can connect." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "New wireless earbuds are charged and in your ears, but music still plays from the phone's own speaker. The earbuds have never been used with this phone. What do you do first?",
        options: [
          "Connect the earbuds to the home Wi-Fi",
          "Pair them with the phone over Bluetooth",
          "Charge them longer and raise the volume",
          "Restart the phone and wait for them",
        ],
        correct_index: 1,
        explanation: "Two Bluetooth devices must be paired before they can talk, and these two have never been introduced. Wi-Fi is tempting because it is also wireless, but Wi-Fi gets a device onto the internet and does not link earbuds to a phone.",
      },
      {
        key: "q2",
        prompt: "A store has two 27-inch monitors side by side. One is Full HD and the other is 4K. What will you notice, and why?",
        options: [
          "The 4K picture is sharper: four times the pixels",
          "The 4K screen is bigger: 4K is a measure of size",
          "The Full HD picture is sharper: bigger pixels",
          "They look the same: both are 27 inches",
        ],
        correct_index: 0,
        explanation: "Both screens are the same size, but 4K fits about 8 million pixels where Full HD fits about 2 million, so the picture is sharper. Equal size does not mean an equal picture, because sharpness comes from the number of pixels and not from the inches.",
      },
      {
        key: "q3",
        prompt: "You plug your phone into a laptop with a USB cable. The phone starts charging, and its photos show up on the laptop. How can one cable do both?",
        options: [
          "The cable charges, and photos move by Bluetooth",
          "The laptop switches the cable between two jobs",
          "The cable charges, and photos move over Wi-Fi",
          "USB carries power and data in the same cable",
        ],
        correct_index: 3,
        explanation: "USB was built to carry power and data together, so one cable charges the phone and moves its photos. Bluetooth is tempting because phones use it so often, but nothing here was paired, and the photos travel through the cable.",
      },
      {
        key: "q4",
        prompt: "A wireless printer worked last week. Today it is on, has paper, and shows no warning light, but nothing prints from your laptop. You moved the laptop to the guest Wi-Fi yesterday. What do you check next?",
        options: [
          "Whether the printer's ink is the right brand",
          "Whether the laptop needs a newer system",
          "Whether both are on the same Wi-Fi network",
          "Whether the document is too large to send",
        ],
        correct_index: 2,
        explanation: "The power and paper are fine, so the connection comes next, and a wireless printer and a computer must be on the same Wi-Fi network to reach each other. A large document is tempting, but a big job prints slowly and does not stop a printer that worked last week.",
      },
      {
        key: "q5",
        prompt: "You are setting up to record a podcast with a microphone, a pair of speakers, a webcam, and a second monitor. Which two send information into the computer?",
        options: [
          "The speakers and the second monitor",
          "The microphone and the speakers",
          "The webcam and the second monitor",
          "The microphone and the webcam",
        ],
        correct_index: 3,
        explanation: "A microphone sends sound in and a webcam sends video in, so both are input devices. Speakers are tempting because they also deal with sound, but they bring sound out of the computer, which makes them output.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "home-gets-online",
    title: "How Your Home Gets Online",
    topic: "networking",
    summary: "The path the internet takes from the street to every device in your home, and why it reaches some rooms better than others.",
    est_minutes: 8,
    body: `You are on a video call in the back bedroom. The picture freezes, then the sound cuts out. In the living room, the same call works fine.

You pay for one internet connection. So why does it reach one room and not the other?

## The path from the street to your screen

Your phone, laptop, TV, and game console are connected so they can share information. That group is a **network**. The **internet** is millions of networks around the world, connected together.

Three pieces bring the internet into your home, and each has one job.

| Piece | What it is | Its one job |
| --- | --- | --- |
| **ISP** (internet service provider) | The company you pay, such as Spectrum, AT&T, or Xfinity | Runs a line to your home, and your plan sets your top speed |
| **Modem** | The box the ISP's line plugs into | Brings the internet into your home |
| **Router** | The box your devices connect to | Shares the connection with every device |

Many homes have one box that is both the modem and the router. The two jobs stay the same.

## What the router actually does

The router takes one connection and shares it with every device. It also keeps track of which device asked for what, so your video call does not end up on the TV.

Each device reaches the router in one of two ways.

| | **Wi-Fi** | **Ethernet cable** |
| --- | --- | --- |
| How data travels | Through the air, by radio | Through a wire to the router |
| Speed | Good near the router | Faster and steadier |
| Walls, floors, and distance | Weaken it | Make no difference |
| Best for | Phones, tablets, laptops | TVs, desktops, game consoles |

## What fiber changes

Older lines are copper wire and carry data as electricity. **Fiber** lines are thin strands of glass that carry data as flashes of light. Fiber is usually the fastest and steadiest kind of home internet.

**Download** means bringing data in, like a video you watch. **Upload** means sending data out, like your side of a video call. On most fiber plans, upload is as fast as download.

## Worked example: fixing the back bedroom

1. Find the router. It is on the floor behind the living room TV, three walls from the bedroom.
2. Skip the faster plan. Walls and distance weaken Wi-Fi, and a faster plan cannot push the signal through them.
3. Move the router somewhere high and central, like a hallway shelf.
4. The TV never moves, so connect it to the router with an ethernet cable.
5. If a big home, or one with more than one floor, is still weak, add a **mesh system**. That is two or three small Wi-Fi boxes that work together.

${HOME_TRY_IT}

${HOME_REMEMBER}`,
    key_points: [
      "A network is a group of connected devices that share information; the internet is millions of networks connected together.",
      "The ISP (internet service provider) is the company you pay for your connection; it runs a line to your home, and your plan sets your top speed.",
      "The modem brings the internet into the home; the router shares it with every device and sends the right data to the right one. They can be one box or two.",
      "Wi-Fi sends data through the air by radio and is convenient, but walls, floors, and distance weaken it; an ethernet cable is a wire to the router that is faster and steadier, best for devices that stay in one place.",
      "To fix weak Wi-Fi in one room, move the router somewhere high and central before paying for a faster plan, because a faster plan cannot push a signal through walls; big or multi-floor homes often need a mesh system (two or three small Wi-Fi boxes that work together).",
      "Fiber sends data as light through glass strands and is usually the fastest and steadiest kind of home internet, and on most fiber plans upload (sending data out) is as fast as download (bringing data in).",
    ],
    glossary: [
      { term: "Network", meaning: "A group of devices connected so they can share information." },
      { term: "ISP (internet service provider)", meaning: "The company you pay to connect your home to the internet." },
      { term: "Modem", meaning: "The box that connects your home to the ISP's line and brings the internet in." },
      { term: "Router", meaning: "The box that shares one internet connection with every device in your home." },
      { term: "Wi-Fi", meaning: "A way for devices to reach the router through the air, using radio." },
      { term: "Ethernet cable", meaning: "A wire from a device to the router that gives a faster, steadier connection than Wi-Fi." },
      { term: "Mesh system", meaning: "Two or three small Wi-Fi boxes that work together to cover a whole home." },
      { term: "Fiber", meaning: "An internet line made of thin glass strands that carries data as flashes of light." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "In a new apartment, the internet company's line comes out of the wall. You own a Wi-Fi router and plug it into power, but nothing gets online. Which piece is missing?",
        options: [
          "A mesh system to spread the signal",
          "A modem to connect to the ISP's line",
          "An ethernet cable for each device",
          "A plan with a higher top speed",
        ],
        correct_index: 1,
        explanation: "The modem is the piece that connects a home to the ISP's line, and the router can only share a connection that the modem has brought in. A mesh system is tempting, but it spreads Wi-Fi that already works and cannot bring the internet into the home.",
      },
      {
        key: "q2",
        prompt: "A game console sits two rooms from the router and never moves. Games stutter there, while phones near the router work fine. What is the most reliable fix?",
        options: [
          "Restart the modem every evening",
          "Upgrade to the ISP's fastest speed plan",
          "Switch the home to a fiber line",
          "Run an ethernet cable to the router",
        ],
        correct_index: 3,
        explanation: "A cable is faster and steadier than Wi-Fi, and walls and distance make no difference to it, so it suits a device that never moves. A faster plan is tempting, but phones near the router already work fine, so the speed coming into the home is not the problem.",
      },
      {
        key: "q3",
        prompt: "A family in a three-floor house has already moved the router to a high shelf on the middle floor. The top floor is still weak. What is the sensible next step?",
        options: [
          "Add a mesh system of two or three boxes",
          "Replace the modem with a newer model",
          "Move the router down to the basement",
          "Pay for a plan with a higher top speed",
        ],
        correct_index: 0,
        explanation: "A mesh system uses two or three Wi-Fi boxes that work together, which is how big homes and homes with several floors get covered. A higher top speed is tempting, but it changes what comes into the home and not how far the Wi-Fi reaches.",
      },
      {
        key: "q4",
        prompt: "Your cousin streams herself playing games, which sends a lot of video out of her home. She is choosing between two plans with the same download speed, and one is fiber. Why might fiber suit her?",
        options: [
          "Fiber works without a modem or a router",
          "Fiber makes her Wi-Fi reach more rooms",
          "On most fiber plans, upload matches download",
          "Fiber plans never slow down at the busiest times",
        ],
        correct_index: 2,
        explanation: "Streaming sends data out, which is upload, and on most fiber plans upload is as fast as download. Fiber does not make Wi-Fi reach farther, because the router and the walls decide how far the signal gets inside the home.",
      },
      {
        key: "q5",
        prompt: "Three people in one home are online at once: a video call, a show on the TV, and a game. Each gets only their own data. Which piece makes sure of that?",
        options: [
          "The ISP, by sending three separate lines",
          "The modem, by splitting the signal in three",
          "The router, by tracking who asked for what",
          "The Wi-Fi, by giving each room its own signal",
        ],
        correct_index: 2,
        explanation: "The router shares one connection and keeps track of which device asked for what, so each one gets its own data. The modem is tempting because everything passes through it, but its only job is to bring the internet into the home.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "addresses-and-tunnels",
    title: "Addresses and Private Tunnels",
    topic: "networking",
    summary: "How information finds the right device, and what keeps it private along the way.",
    est_minutes: 8,
    body: `Three people in one home stream three different shows on one connection. Nobody gets the wrong show.

At an airport, you join the free Wi-Fi and open your bank. How does data find the one right device, and who can read it on the way?

## How data finds your device

Every device on a network has an **IP address**, a number that says where to deliver information. One looks like 192.168.1.24. When your phone joins Wi-Fi, the router hands it one.

| | Public IP address | Private IP address |
| --- | --- | --- |
| Who gives it out | Your ISP | Your router |
| Who can see it | The rest of the internet | Only devices in your home |

Data arrives at the home's one public address. The router passes it to the private address of the device that asked.

Data travels in small chunks called **packets**. Each is labeled with where it is going, and they are put back together on arrival.

## How a name becomes a number

Websites have IP addresses too, but people use names. **DNS** (the domain name system) turns the name you type into the number computers need. It works like the contacts list on a phone: you tap a name, and the phone looks up the number.

When a browser cannot find a site, this lookup has often failed and the site is fine.

## What HTTPS already hides

**Encryption** means scrambling data so only the right party can read it. On the web it is called **HTTPS**, and most sites and apps use it. Look for "https" at the start of an address, or a padlock in some browsers.

With HTTPS, other people on the same Wi-Fi mostly cannot read your password. The network can still see which sites you connect to.

On public Wi-Fi, the bigger risks are fakes: a network with a name close to the real one, or a copy of your bank's site. A padlock means the connection is private. It does not prove the site is real.

## What a VPN adds

A **VPN** (virtual private network) builds a private tunnel from your device to a computer run by a VPN company or your employer. Everything travels through it scrambled, so the network you are on cannot see which sites you visit.

A VPN is one more layer. It is not what makes banking safe, and it cannot stop you from typing a password into a fake site.

## Worked example: checking your bank at the airport

1. Join the right network. Ask staff for its exact name.
2. Open the bank's own app, or type its address yourself. Do not follow a link.
3. HTTPS does its job. The Wi-Fi's owner sees that you reached your bank, and nothing inside.
4. Turn on a VPN, and the owner sees only a connection to the VPN. The VPN company now sees which sites you visit, so pick one you trust.

## Try it

1. On a phone, open Settings, tap Wi-Fi, and tap your network. Find the IP address. It will probably start with 192.168 or 10.
2. In a browser, search for "what is my IP." You should see a different number: your home's public address.
3. Open any website and tap the address bar. The full address should start with "https."

No device handy? Ask someone to show you the IP address on their phone.

## Remember this

- Every device has an IP address, and the router gets data to the right one.
- DNS turns the site name you type into the IP address computers need.
- HTTPS already scrambles what you send to most sites, but a padlock does not prove a site is real.
- A VPN hides which sites you visit from the network you are on, and the VPN company can see them instead.`,
    key_points: [
      "An IP address is a number that identifies a device on a network so information can be delivered to it.",
      "A home has one public IP address from the ISP; the router gives each device a private address and delivers incoming data to the right device.",
      "Data travels in small chunks called packets that are labeled with where they are going and put back together on arrival.",
      "DNS turns the website name you type into the IP address computers need, like the contacts list on a phone.",
      "Most sites and apps already encrypt (scramble) what you send using HTTPS, shown by https or a padlock in the address, so others on the same Wi-Fi mostly cannot read it; the network can still see which sites you visit.",
      "On public Wi-Fi the bigger risks are fake Wi-Fi networks and fake websites; the padlock means the connection is private, not that the site is the real one.",
      "A VPN builds an encrypted private tunnel that hides which sites you visit from the network you are on; it is one more layer, not the thing that makes banking safe, because whoever runs the VPN can see which sites you visit and it will not stop you from using a fake website.",
    ],
    glossary: [
      { term: "IP address", meaning: "A number that works as a device's address on a network, so information can be delivered to it." },
      { term: "Public IP address", meaning: "The one address your whole home shows to the rest of the internet." },
      { term: "Private IP address", meaning: "The address your router gives each device for use inside your home." },
      { term: "Packet", meaning: "One of the small labeled chunks that data is split into when it travels." },
      { term: "DNS", meaning: "The lookup system that turns a website's name into the number computers use to find it." },
      { term: "Encryption", meaning: "Scrambling data so that only the right party can read it." },
      { term: "HTTPS", meaning: "The encryption most websites and apps use, shown by https at the start of an address." },
      { term: "VPN", meaning: "A private, scrambled tunnel between your device and a computer run by a VPN company or your employer." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "You type a site's name, and your browser says it cannot find the site. On the same Wi-Fi, a friend's laptop loads that site without trouble. What most likely failed on your device?",
        options: [
          "The site's own computers went offline",
          "The DNS lookup that turns a name into a number",
          "The HTTPS scrambling between you and the site",
          "The router ran out of private IP addresses",
        ],
        correct_index: 1,
        explanation: "DNS is the lookup step, and when it fails your browser has no number to go to, even though the site is still there. The site cannot be offline, because the same site loads for your friend.",
      },
      {
        key: "q2",
        prompt: "Your phone's Wi-Fi settings show the address 192.168.1.24. A website that displays \"your IP address\" shows a completely different number. Why?",
        options: [
          "The website is guessing, because it cannot see any address",
          "A VPN is running and has swapped the address",
          "The phone shows a private address, the site a public one",
          "The phone's address changes with each new page",
        ],
        correct_index: 2,
        explanation: "The router gives each device a private address for use inside the home, and the rest of the internet sees only the home's one public address. A VPN would also change what the site sees, but two different numbers is normal on any home network without one.",
      },
      {
        key: "q3",
        prompt: "On free airport Wi-Fi, you open your bank's real app and sign in. What can the people running that Wi-Fi most likely see?",
        options: [
          "Your password, but not your balance",
          "Everything you do, because public Wi-Fi is wide open",
          "Nothing, not even where you connected",
          "That you reached your bank, and nothing inside",
        ],
        correct_index: 3,
        explanation: "The bank's app scrambles what you send, so the network can see where you connected but not your password or balance. \"Everything\" is the common fear, but encryption means the network sees the connection and not what is inside it.",
      },
      {
        key: "q4",
        prompt: "A text links to a page that looks exactly like your bank's sign-in page. The address starts with https and shows a padlock, but the bank's name is spelled slightly wrong. What does the padlock tell you?",
        options: [
          "The connection is private, not that the site is real",
          "The bank has checked this page and approved it as real",
          "The page is safe as long as you use a VPN",
          "The text message came from the bank itself",
        ],
        correct_index: 0,
        explanation: "HTTPS only means nobody between you and the site can read what you send, and a fake site can have it too. A VPN would not help here, because it hides where you go from the network and does nothing about a fake page.",
      },
      {
        key: "q5",
        prompt: "A friend says, \"I use a VPN, so nobody can see what I do online.\" Which part of that is wrong?",
        options: [
          "A VPN only works on a home network",
          "The VPN company can see which sites they visit",
          "A VPN switches off HTTPS while it runs",
          "The Wi-Fi owner can still see every site they visit",
        ],
        correct_index: 1,
        explanation: "A VPN moves the trust: the network you are on stops seeing which sites you visit, and whoever runs the VPN can see them instead. The Wi-Fi owner is the one party a VPN does hide your sites from, so that answer has it backwards.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "what-the-cloud-is",
    title: "What \"the Cloud\" Really Is",
    topic: "cloud",
    summary: "Where your files and apps live when they're \"in the cloud,\" and what that means for you.",
    est_minutes: 8,
    body: `Your phone says "Storage almost full." It offers to move your photos "to the cloud" for a few dollars a month.

Where would the photos actually go?

## Where the cloud actually is

**The cloud** means computers owned by someone else that you use over the internet. Nothing floats. Your photos sit on a **server**, a computer whose job is to store things or do work for other computers.

Thousands of servers fill huge buildings called **data centers**, with backup power, heavy cooling, and guards. Companies like Amazon, Google, and Microsoft own many of them and rent out the space and computing power.

> Using the cloud is like renting a storage unit. Someone else owns the building and keeps it locked and running. You hold the key.

## What the cloud does for you

| | Cloud storage | Cloud apps |
| --- | --- | --- |
| What lives on the servers | Your files | The program itself |
| Examples | iCloud, Google Drive, OneDrive, Dropbox | Gmail, Netflix, Google Docs, online banking |
| What your device does | Keeps or fetches a copy | Mostly shows the result |

You use a cloud app through a web browser or a small app.

A **backup** is a second copy kept somewhere else. Cloud storage can make one for you, if backup is turned on.

## What you gain and what you give up

| | File only on your phone | File also in the cloud |
| --- | --- | --- |
| Phone lost or broken | The file is gone | Sign in on a new phone and it returns |
| No internet | Still there | Usually out of reach |
| Your other devices | Cannot see it | Can open it after you sign in |
| Who can get in | Whoever holds the phone | Whoever has your account password |
| Cost | Nothing extra | Some space free, then a monthly fee |

You are also trusting a company, because your files live on its computers under its rules. And your account is the key to everything, so it needs a strong password and two-step sign-in.

## Worked example: the phone that fell in the lake

1. Backup is on. Whenever the phone is on Wi-Fi, it copies new photos to the company's servers. By Friday night, all 3,000 photos have a second copy there.
2. On Saturday you spend the day at a lake with no signal and take 40 photos. Nothing can be copied.
3. That evening the phone slips into the water. The hardware is ruined.
4. On a new phone, you sign in to the same account. The 3,000 photos come back from the servers.
5. Saturday's 40 photos are gone. A backup only protects what was copied before the loss.

## Try it

1. On an iPhone, open Settings, tap your name, then tap iCloud. On most Android phones, open the Photos app and tap your profile picture.
2. You should see whether backup is on, and how much space you have used out of your total.
3. Switch on airplane mode and make sure Wi-Fi is off too. Open an email or streaming app and try to load something new. It will not load, because the app cannot reach its servers. Switch airplane mode back off.

No device handy? Ask someone whether the photos on their phone are backed up, and where.

## Remember this

- The cloud is other people's computers that you use over the internet.
- Those computers are called servers, and they sit in big buildings called data centers.
- Cloud storage keeps your files online, and cloud apps run online.
- A cloud backup saves your files when a device is lost, but only the files copied before the loss.
- The cloud needs an internet connection and a well-protected account.`,
    key_points: [
      "The cloud is computers owned by someone else that you use over the internet.",
      "Those computers are servers housed in large buildings called data centers, run by companies like Amazon, Google, and Microsoft.",
      "Cloud storage keeps your files on those servers; cloud apps are programs that run on those servers and are used through a browser or small app.",
      "A backup is a second copy kept somewhere else; with backup turned on, the cloud protects files if a device is lost or broken and lets you reach them from any device, but only files copied before the loss are saved.",
      "Trade-offs: you usually need an internet connection, extra space can cost money, and you are trusting a company with your files.",
      "Your account is the key to everything you keep in the cloud, so it needs a strong password and two-step sign-in.",
    ],
    glossary: [
      { term: "The cloud", meaning: "Computers owned by someone else that you use over the internet." },
      { term: "Server", meaning: "A computer whose job is to store things or do work for other computers." },
      { term: "Data center", meaning: "A huge building filled with thousands of servers that run all day and night." },
      { term: "Cloud storage", meaning: "A service that keeps your files on a company's servers so you can reach them from any device." },
      { term: "Cloud app", meaning: "A program that runs on a company's servers and that you use through a browser or a small app." },
      { term: "Backup", meaning: "A second copy of your files kept somewhere else in case the first copy is lost." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "Photo backup is on, and your phone was on Wi-Fi every night this week. On Saturday you take photos all day with no internet, and that evening the phone is stolen. Which photos come back on a new phone?",
        options: [
          "All of them, since backup was switched on",
          "None of them, since the phone itself is gone",
          "Everything except the photos from Saturday",
          "Only Saturday's photos, since they are newest",
        ],
        correct_index: 2,
        explanation: "A backup only protects what was copied to the servers, and Saturday's photos never left the phone because it had no connection. \"All of them\" is tempting, but switching backup on does not help photos that never had a chance to copy.",
      },
      {
        key: "q2",
        prompt: "You are on a plane with no internet. You want to finish a document that you keep only in a cloud app, and it will not open. Why?",
        options: [
          "The app locks files after a day without use",
          "The document was moved to another account",
          "Your device ran out of memory to open it",
          "It sits on a server you cannot reach offline",
        ],
        correct_index: 3,
        explanation: "A cloud file lives on a server, and without a connection your device cannot reach it unless a copy was saved on the device first. Memory is tempting when something will not open, but the device has nothing to open until it can reach the server.",
      },
      {
        key: "q3",
        prompt: "A friend reuses one short password everywhere, including the account that holds all their cloud photos. A shopping site they use gets broken into. What is the real danger?",
        options: [
          "Someone tries that password on the cloud account",
          "The shopping site deletes the photos it finds",
          "The data center loses the photos in the break-in",
          "The phone stops backing up any new photos",
        ],
        correct_index: 0,
        explanation: "The account is the key to everything in the cloud, so a stolen password that also fits that account opens all the files. The shopping site cannot reach the photos itself, but a password leaked from it can be tried anywhere.",
      },
      {
        key: "q4",
        prompt: "You edit a slideshow in a web browser on an inexpensive school laptop, and it runs smoothly. A classmate asks how a basic laptop can do that. What is the best answer?",
        options: [
          "The browser turns storage into extra memory",
          "The app runs on servers and the laptop shows it",
          "The slideshow is small enough to skip the laptop's CPU",
          "School Wi-Fi is fast enough to do the work",
        ],
        correct_index: 1,
        explanation: "A cloud app does its heavy work on servers in a data center, and your device mostly shows what comes back. Fast Wi-Fi helps the result arrive quickly, but it does not do the work of running the app.",
      },
      {
        key: "q5",
        prompt: "A news story says a company is building a huge data center near your town. A neighbor asks what that has to do with \"the cloud.\" What do you say?",
        options: [
          "It sends files up to satellites for storage",
          "It is the cloud: a building full of servers",
          "It is a spare copy in case the cloud fails",
          "It is where the internet's cables all start",
        ],
        correct_index: 1,
        explanation: "The cloud is real servers in real buildings, and a data center is one of those buildings. Satellites are tempting because of the word cloud, but the files are kept on the ground and reached over ordinary internet lines.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "how-ai-learns",
    title: "How AI Learns",
    topic: "ai",
    summary: "What AI is, what today's AI can and can't do, and how a machine learns from examples.",
    est_minutes: 8,
    body: `An email lands in your spam folder before you ever see it. Nobody at the email company read it. Nobody wrote a rule naming that exact message.

So how did the software decide it was junk?

## Why written rules run out

**Artificial intelligence**, or **AI**, is software that does tasks that normally take human thinking, like recognizing a face, understanding speech, or sorting email. It is a program running on regular hardware, not a robot brain.

Regular software follows rules a person wrote: "If the password is wrong, show an error." Spam is harder. Block the word "free" and you block a real note from a friend.

**Machine learning** takes a different route. People show the computer a huge number of examples and let it find the patterns itself.

| | Regular software | Machine learning |
| --- | --- | --- |
| Where the rules come from | A person writes them | The computer finds patterns in examples |
| Works well when | The rules are simple and clear | There are too many exceptions to list |
| When it is wrong | A person fixes the rule | It needs more or better examples |

## How training works: a spam filter, step by step

The learning stage is called **training**.

1. Collect examples. Say people label 10,000 emails as "spam" or "not spam." Those labeled examples are the **training data**.
2. Guess. The program reads the first email and guesses "not spam."
3. Check. The label says "spam," so the guess was wrong.
4. Adjust. The program changes itself a tiny bit, so that kind of email leans toward "spam" next time.
5. Repeat, millions of times. Patterns build up: prize offers, urgent warnings, and odd links usually mean spam.

The finished program, holding the patterns it found, is called a **model**.

## Why the examples decide everything

- If the data is missing something, the AI will be bad at it. A voice assistant trained mostly on one accent struggles with others.
- If the data holds unfair patterns, the AI learns those too. That is called **bias**. A hiring tool trained on a company's old hiring decisions can repeat that company's old habits.
- If the data is old, the AI does not know what happened after.

## What today's AI can and cannot do

Some AI tools do one job, like a spam filter or a map app. Others do many. One chatbot can write, read a photo, and write computer code.

All of them are built from patterns in examples. None understands or wants things the way a person does, and all of them can be wrong without knowing it. Headlines about AI "taking over" are guesses about the future, and experts disagree about them.

## Try it

1. Open your email and find the spam or junk folder. Read the subject lines only. Do not open the messages or tap any links.
2. Look at five subject lines and notice what they share: prizes, urgent warnings, strange senders. Those are the kinds of patterns the filter learned.
3. Look for one mistake, such as a real message sitting in spam. Mark it "Not spam." You should see it move to your inbox, and your label gives the filter one more example.

No device handy? Ask someone about a time autocorrect or voice typing got their words wrong.

## Remember this

- AI is software that does tasks that normally take human thinking.
- Machine learning finds patterns in examples and does not follow rules a person wrote.
- Training means guessing, checking, and adjusting millions of times, and the result is called a model.
- Gaps, bias, or old information in the training data show up in what the AI does.
- Today's AI does not understand or want things like a person does, and it can be wrong without knowing it.`,
    key_points: [
      "AI is software that does tasks that normally take human thinking; it is a program, not a robot brain.",
      "Today's AI is built from patterns in examples; some tools do one job (a spam filter) and some do many (a chatbot that writes, reads images, and writes code), but none understands or wants things the way a person does, and all can be wrong.",
      "Machine learning means the computer finds patterns from a huge number of examples instead of following rules a person wrote, which suits jobs with too many exceptions to list.",
      "Training is the learning stage (guess, check, adjust, millions of times) and the result is a model.",
      "Training data is the examples an AI learns from; gaps, bias, or old data in it show up in what the AI does.",
      "AI finds patterns rather than understanding, so it can be wrong without knowing it.",
    ],
    glossary: [
      { term: "Artificial intelligence (AI)", meaning: "Software that does tasks that normally take human thinking, like recognizing a face or sorting email." },
      { term: "Machine learning", meaning: "A way of building software where the computer finds patterns in many examples instead of following written rules." },
      { term: "Training", meaning: "The learning stage, where a program guesses, checks its guess, and adjusts itself millions of times." },
      { term: "Model", meaning: "The finished program that holds the patterns found during training." },
      { term: "Training data", meaning: "The examples an AI learns from." },
      { term: "Bias", meaning: "An unfair pattern that an AI picks up from its training data and then repeats." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "A voice assistant understands callers from one region well and keeps mishearing callers from another. What is the most likely cause?",
        options: [
          "Its rules were written with only one region in mind",
          "Its training data had few voices from the second",
          "Its model was trained for too many rounds",
          "Its microphone works better at one pitch",
        ],
        correct_index: 1,
        explanation: "A model is only as good as its examples, so voices that were rare in the training data become a weak spot. Written rules are tempting, but nobody wrote rules for accents, because the program found its own patterns in the voices it was given.",
      },
      {
        key: "q2",
        prompt: "A company needs software to check that a typed ZIP code has exactly five digits. A teammate suggests training a machine learning model on a million examples. What is the better call?",
        options: [
          "Train the model, since learning beats rules",
          "Train it, but on ten million examples",
          "Write a simple rule, since the rule is clear",
          "Use a chatbot, since it does many jobs",
        ],
        correct_index: 2,
        explanation: "When a rule is simple and has no exceptions, a person can write it and it will be right every time. Training a model is tempting because it sounds more advanced, but machine learning is for jobs with too many exceptions to list, and a model can still guess wrong.",
      },
      {
        key: "q3",
        prompt: "A hiring tool was trained on ten years of one company's hiring decisions. It keeps ranking graduates of the same two colleges at the top, even over stronger applicants. What is happening?",
        options: [
          "It has learned what makes a good employee",
          "It is following a rule that someone at the company typed",
          "It needs a faster computer to rank fairly",
          "It learned the company's old habits from its data",
        ],
        correct_index: 3,
        explanation: "The tool found the patterns in past decisions, including the unfair ones, which is called bias. It has not learned what makes a good employee, only what this company chose before.",
      },
      {
        key: "q4",
        prompt: "A photo app sorts your pictures by who is in them. It labels your cousin as your aunt and shows no sign of doubt. What does this tell you about how the app works?",
        options: [
          "It matches patterns and cannot tell when it is wrong",
          "It understands your family but made a small typing slip",
          "It was never trained and is guessing at random",
          "It follows a written rule about family faces",
        ],
        correct_index: 0,
        explanation: "The app compares patterns in faces, and two relatives can share enough of a pattern to fool it without it knowing. It is not guessing at random, because it was trained on many faces and gets most of them right.",
      },
      {
        key: "q5",
        prompt: "A headline says AI will soon \"want\" to take control. Based on how today's AI works, what is the fair response?",
        options: [
          "It is settled, since chatbots already do many jobs",
          "It is a guess about the future, and experts disagree",
          "It is false, since AI can only ever do one job",
          "It is true of chatbots but not of spam filters",
        ],
        correct_index: 1,
        explanation: "Today's AI works from patterns in examples and does not want things the way a person does, so claims about the future are guesses that experts disagree about. Doing many jobs is not the same as wanting something, because a chatbot that writes and reads photos is still matching patterns.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "how-chatbots-answer",
    title: "How AI Chatbots Come Up With Answers",
    topic: "ai",
    summary: "What a chatbot is doing when it writes an answer, why it can be wrong, and how to use it well.",
    est_minutes: 8,
    body: `You ask a chatbot for a quote for your essay. It gives you a perfect one, with the author's name and the year. Later you search for it, and the quote does not exist anywhere.

The chatbot was not joking, and it was not broken. So why did it write that?

## What a chatbot does when you ask

Tools like ChatGPT, Claude, and Gemini are chatbots. Inside each one is a **large language model**, or **LLM**. It is an AI trained on an enormous amount of text from books, articles, and websites.

An LLM does one basic thing. It predicts what word should come next. If someone says "peanut butter and," you think "jelly." You did not look that up. You have heard those words together many times.

An LLM does the same with patterns from billions of pages. It reads your question, picks a likely next word, then the next, until the answer is done.

## Why it can be confidently wrong

Likely words are usually true words. Sometimes they are not. When an LLM states something false as if it were a fact, that is called a **hallucination**. It might invent a quote, a statistic, a court case, or a book.

It uses the same calm, sure voice either way. It is not lying. It cannot reliably tell when it is wrong.

Many chatbots can also search the web and show their **sources**, the pages they used.

| | Answering from training alone | Answering after a web search |
| --- | --- | --- |
| Where the words come from | Patterns in its training text | Patterns, plus pages it just read |
| Shows sources | No | Usually |
| Can still be wrong | Yes | Yes, it can misread a page |

A chatbot can also answer without searching at all. So open the source and check that it says what the chatbot claims.

## Worked example: turning a weak prompt into a useful one

What you type is called a **prompt**.

1. Start with "Write an email." The result is bland, because the model has to guess everything.
2. Be specific: "Write a short, polite email asking my landlord to fix a leaking kitchen faucet this week." Now you could send it.
3. Give background: "I already reported it on the 3rd and the 10th." The email now mentions both dates.
4. Follow up: "Shorter, and a little firmer." Treat it as a conversation and keep adjusting.

## When to check, and what to keep out

Use a chatbot freely for drafts, ideas, summaries, and explanations. Before you rely on an answer about your health, your money, or a legal question, check it against a source you trust. Do the same for anything you will repeat as fact.

What you type is sent to the company's computers. Do not paste in passwords, Social Security numbers, or other people's private details.

## Try it

1. Open any app where you can type, such as notes. Type "I am going to the" and stop.
2. Look at the suggested words above the keyboard. Tap the middle suggestion ten times.
3. Read the sentence. It should sound like real writing but say nothing you meant.

That is next-word prediction on a small scale.

No device handy? Ask someone who uses a chatbot whether it has ever told them something false, and how they found out.

## Remember this

- A chatbot runs on a large language model trained on huge amounts of text.
- It writes by predicting the most likely next word, over and over.
- A false answer stated as fact is called a hallucination, and it sounds as sure as a true one.
- A chatbot that shows sources can still misread them, so open the source yourself.
- A specific prompt with background gets a better answer, and important answers need a check against a trusted source.`,
    key_points: [
      "A chatbot runs on a large language model (LLM), an AI trained on an enormous amount of text.",
      "An LLM writes by predicting the most likely next word, over and over, based on patterns in its training text.",
      "Because it predicts likely words, it can state false things in the same sure voice it uses for true ones; that is called a hallucination.",
      "Many chatbots can also search the web and show sources, but they can misread a page or answer without searching, so open the source and check that it says what the chatbot claims.",
      "A prompt is what you type in; specific prompts with background, plus follow-ups, get better answers.",
      "Check important answers (health, money, legal, facts you will repeat) against a trusted source.",
      "What you type is sent to the company's computers, so do not paste in passwords, Social Security numbers, or other people's private details.",
    ],
    glossary: [
      { term: "Chatbot", meaning: "An AI tool you type questions to that writes back in everyday language." },
      { term: "Large language model (LLM)", meaning: "The AI inside a chatbot, trained on an enormous amount of text to predict what word comes next." },
      { term: "Hallucination", meaning: "Something false that a chatbot states as if it were a fact." },
      { term: "Source", meaning: "A page a chatbot says it used for its answer, which you can open and check." },
      { term: "Prompt", meaning: "What you type into a chatbot to tell it what you want." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "A chatbot gives you a statistic for a work report and names a website as its source. What should you do before you use the number?",
        options: [
          "Ask the chatbot whether it is sure about it",
          "Use it, since a source was named",
          "Open the source and check it says that",
          "Ask again and use what it repeats",
        ],
        correct_index: 2,
        explanation: "A chatbot can invent a number or misread a real page, so the only real check is reading the source yourself. Asking whether it is sure is tempting, but its reply is also predicted words, and it cannot reliably tell when it is wrong.",
      },
      {
        key: "q2",
        prompt: "You ask a chatbot the same question twice. The two answers are worded differently, and one small fact has changed. What does that tell you about how it works?",
        options: [
          "It builds each answer from likely next words",
          "It pulls from a stored list that has errors",
          "It retrained itself between your two questions",
          "It copied two different websites word for word",
        ],
        correct_index: 0,
        explanation: "An LLM writes each answer fresh by choosing likely next words, so the wording, and sometimes a fact, can shift from one try to the next. There is no stored list of answers behind it, which is also why it has no fixed record to check itself against.",
      },
      {
        key: "q3",
        prompt: "You want help writing to your landlord about a broken heater. Which prompt will get the most useful draft?",
        options: [
          "Write the best, most professional, most persuasive email anyone has ever sent to a landlord.",
          "I have a landlord problem and I am really stressed about it. Can you write something that helps?",
          "Write an email to my landlord. Make it good, and make sure that it works and gets results.",
          "Write a short, firm email asking my landlord to fix the heater by Friday. I reported it on the 2nd.",
        ],
        correct_index: 3,
        explanation: "It says what to write, who it is for, the tone, the deadline, and the background, so the model has nothing left to guess. The \"best, most professional\" prompt is just as long, but it adds praise words and no facts the model can use.",
      },
      {
        key: "q4",
        prompt: "A classmate pastes a friend's full name, home address, and medical details into a chatbot to get help writing a get-well card. What is the problem?",
        options: [
          "Chatbots refuse to write personal cards",
          "Other people's private details were sent out",
          "Long prompts always give worse answers",
          "The chatbot will publish the details on the internet",
        ],
        correct_index: 1,
        explanation: "What you type is sent to the company's computers, so other people's private details should stay out of a prompt. The chatbot will not publish them for everyone to see, but once they are sent you cannot take them back, and the friend never agreed to share them.",
      },
      {
        key: "q5",
        prompt: "A chatbot with web search answers your question about a medicine dose and lists two sources. Which statement is accurate?",
        options: [
          "Searching means the answer cannot be made up",
          "Listed sources mean an expert has reviewed it",
          "It can still misread a page, so check it",
          "It is safe when both sources are well known",
        ],
        correct_index: 2,
        explanation: "Search gives the model pages to read, but the answer is still built from predicted words, and it can misread a page. Searching makes a made-up answer less likely, but it does not rule one out, and a medicine dose is worth checking with a trusted source.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "staying-safe-online",
    title: "Staying Safe Online",
    topic: "security",
    summary: "Four habits that block most online break-ins and scams.",
    est_minutes: 8,
    body: `A text arrives: "Your package could not be delivered. Tap here to reschedule." You are expecting a package.

Your thumb is already moving. How do you tell a real message from a trap, and what protects you if you guess wrong?

## How most break-ins really happen

Most break-ins are simple. Someone guesses or steals a password, or tricks a person into handing it over. Four habits block most of them: a long, different password for every account, spotting fake messages, two-step sign-in, and updates.

## Why every account needs its own long password

A strong password is long. Length matters more than odd symbols. Four random words, like "purple-table-rocket-lake," beat "P@ssw0rd!" and are easier to type.

The bigger danger is reuse. Companies get broken into, and the stolen passwords get tried on other sites. One reused password can open your email and your bank.

A **password manager** is an app that creates passwords, stores them locked up, and fills them in for you. You remember one strong password. Phones and web browsers have one built in.

## Worked example: four signs in the package text

**Phishing** is a fake message made to look real, so you will tap a link, open a file, or give up a password. It comes by email, text, or phone call, with the same signs.

1. Pressure. "Could not be delivered" is written to make you act fast.
2. A link you did not ask for. The text wants you to tap one.
3. A sender that is a little off. It came from a number you do not know. In email, look for addresses like "amaz0n-support."
4. A request for money, gift cards, or codes. The page behind a link like this often asks for one.
So do not tap. Open the store's app yourself and check the order. A real problem will still be there.

## What a second step adds

**Two-step sign-in** (also called two-factor authentication, or 2FA) means signing in takes your password plus a second thing. A thief who has only your password is stuck.

| Method | What it is | How strong |
| --- | --- | --- |
| Texted code | A code sent to your phone number | Good, and better than nothing |
| Authenticator app | A code made by an app on your phone | Stronger |
| **Passkey** | Signing in with your phone, fingerprint, or face, with no password | Strongest, because a fake page has nothing to steal |

Turn it on for your email first. Email is how every other account resets its password. Never read a code to anyone who calls or texts you. No real company asks for it.

## Why updates matter, and what to do after a slip

**Updates** fix weak spots that criminals have learned to use, so turn on automatic updates.

If something goes wrong, change that password right away, and anywhere else you used it. Turn on two-step sign-in, and call your bank if money is involved.

## Try it

1. On your phone, search for "passwords" and open your saved passwords.
2. Look for a security check or a list of warnings. You should see any passwords that are reused, weak, or found in a known leak.
3. Open your email account's security settings and find two-step sign-in, often called 2-Step Verification. You should see whether it is on.

No device handy? Ask an adult at home whether their email uses two-step sign-in.

## Remember this

- Use a long, different password for every account, and let a password manager remember them.
- Phishing is a fake message built to trick you, so skip the link and go to the real app or site yourself.
- Two-step sign-in stops someone who has only your password, and email is the first account to protect.
- A passkey or an authenticator app is stronger than a texted code, and a texted code still beats nothing.
- Updates close the weak spots that criminals use.`,
    key_points: [
      "Strong passwords are long, and every account should have a different one so one break-in doesn't open the rest.",
      "A password manager creates, stores, and fills in passwords so you only need to remember one.",
      "Phishing is a fake message (email, text, or call) made to look real to trick you into clicking or giving up information; the signs are pressure, an unexpected link, a sender that is a little off, and a request for money or codes, and the safe move is to go to the real site or app yourself.",
      "Two-step sign-in (2FA) requires a second thing besides the password, which stops someone who only has your password; turn it on for email first and never share the code.",
      "A passkey (signing in with your phone, fingerprint, or face instead of a password) or an authenticator app is stronger than a texted code, but a texted code still beats nothing.",
      "Updates fix the weak spots criminals use, so keep devices and apps updated.",
      "If an account is broken into, change that password right away and anywhere else it was used, turn on two-step sign-in, and call your bank if money is involved.",
    ],
    glossary: [
      { term: "Password manager", meaning: "An app that creates strong passwords, keeps them locked up, and fills them in for you." },
      { term: "Phishing", meaning: "A fake message made to look real so you will tap a link or give up a password." },
      { term: "Two-step sign-in (2FA)", meaning: "Signing in with your password plus a second thing, like a code, so a stolen password is not enough." },
      { term: "Authenticator app", meaning: "An app on your phone that makes the sign-in codes for two-step sign-in." },
      { term: "Passkey", meaning: "A way to sign in with your phone, fingerprint, or face instead of typing a password." },
      { term: "Update", meaning: "A new version of software that fixes weak spots criminals could use." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "A text says your bank account is locked and gives a link to sign in and fix it. You do have an account at that bank. What is the safest move?",
        options: [
          "Tap the link, but check for a padlock first",
          "Open the bank's app yourself and look there",
          "Reply and ask the sender to prove who it is",
          "Wait to see whether a second text arrives",
        ],
        correct_index: 1,
        explanation: "Pressure plus a sign-in link is the classic phishing pattern, and going to the real app yourself is safe whether the text is real or fake. Checking for a padlock is tempting, but a fake page can show one too.",
      },
      {
        key: "q2",
        prompt: "You use the same password for a small forum, your email, and your bank. The forum announces that it was broken into. Which of your accounts are at risk?",
        options: [
          "Only the forum, since the break-in was there",
          "The forum and email, since banks block thieves",
          "None of them, if the password was a long one",
          "All three, since stolen passwords get reused",
        ],
        correct_index: 3,
        explanation: "Stolen passwords get tried on other sites, so one reused password opens every account that shares it. A long password is tempting protection, but length does not help once the password itself has been stolen.",
      },
      {
        key: "q3",
        prompt: "Someone calls, says they are from your phone company, and asks you to read back the six-digit code that was just texted to you \"to verify your account.\" What is going on?",
        options: [
          "They are signing in as you and need the code",
          "They are testing that your phone gets texts",
          "They are confirming who you are, as usual",
          "They are replacing a code that had expired",
        ],
        correct_index: 0,
        explanation: "That code is your second step, so a caller who asks for it is trying to finish signing in to your account. It sounds like a routine identity check, but no real company asks you to read a sign-in code back to them.",
      },
      {
        key: "q4",
        prompt: "Your email offers three ways to protect sign-in: a texted code, an authenticator app, or a passkey. All three work on your phone, and you have time to set up one. Which is strongest?",
        options: [
          "The texted code, since it uses your number",
          "The authenticator app, since codes change",
          "The passkey, since there is nothing to steal",
          "They are equal, since each adds a step",
        ],
        correct_index: 2,
        explanation: "A passkey signs you in with your phone, fingerprint, or face, so a fake page has no password or code to capture. An authenticator app is strong too, but its code can still be typed into a fake page by mistake.",
      },
      {
        key: "q5",
        prompt: "You are choosing between two passwords: \"P@ssw0rd!\" and \"copper-window-tiger-sunset.\" Which is stronger, and why?",
        options: [
          "The first, since it mixes symbols and numbers",
          "The second, since length beats odd symbols",
          "The first, since it is harder to type quickly",
          "Neither, since both are built from real words",
        ],
        correct_index: 1,
        explanation: "Length matters more than odd symbols, and four random words are long, hard to guess, and still easy to type. Swapped symbols look clever, but a short password built on a common word is still short.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "new-tech-around-you",
    title: "New Tech Around You",
    topic: "emerging",
    summary: "What VR and AR are, and how tiny computers ended up inside everyday things.",
    est_minutes: 8,
    body: `A football game on TV shows a yellow line across the field. The players run right over it. The line is not painted on the grass, and nobody in the stadium can see it.

At home, the heat clicks on by itself when the room gets cold. How do computers add things to what you see, and how did they end up inside ordinary objects?

## How VR and AR change what you see

| | Virtual reality (VR) | Augmented reality (AR) |
| --- | --- | --- |
| What you see | A world made entirely by a computer | The real world, with computer-made things added |
| What you use | A headset that covers your eyes | A phone, glasses, or a headset with cameras |
| Examples | Games, and practice for pilots, surgeons, and welders | Face filters, a couch shown in your room before you buy it, the yellow first-down line |

In a VR headset, sensors track how your head moves, and the picture moves with you. That is why it feels like standing in another place. Practice in VR is useful because a mistake there costs nothing.

VR replaces what you see. AR adds to what you see.

## What a microcontroller is

A **microcontroller** is a tiny, cheap computer on a single chip, built to do one simple job over and over. It has a small processor, a little memory, and connections for buttons, lights, sensors, and motors.

Microcontrollers are in almost everything with a button or a beep: the microwave, the washing machine, the TV remote, a car's power windows. A modern car has dozens. Small boards like an Arduino or a Raspberry Pi Pico let you program one yourself.

## Worked example: one loop inside a thermostat

A microcontroller repeats one loop: check a **sensor**, decide, act. A sensor is a part that measures something real, like temperature, light, or motion.

1. You set the thermostat to 68 degrees.
2. Check. The sensor reads 66.
3. Decide. 66 is below 68.
4. Act. The heat turns on.
5. Check again. When the sensor reads 68, the heat turns off.

The loop never stops.

## What makes a device "smart"

Add a small computer and an internet connection to an everyday object, and you have a **smart device**. A smart doorbell sends video to your phone. A smart plug lets you turn off a lamp from across town. A fitness watch counts your steps and sends them to an app.

All of these connected objects together are called the **Internet of Things**, or IoT.

Every smart device is a small computer on your home network. Give it a strong password and keep it updated. Think about what it can see or hear before you put it in a room.

## Try it

1. On a phone, open a camera app that has filters or effects. Pick one that adds something to your face or to the room. (An iPhone also has a built-in AR app called Measure.)
2. Move the phone slowly. The added object should stay stuck to the real thing. That is AR: the real view, with something added.
3. Now look around the room. Find three things with a button or a beep that are not phones or computers. Each one has a microcontroller inside.

No device handy? Do step 3 in a kitchen, and say what each thing checks before it acts.

## Remember this

- VR replaces what you see with a computer-made world, and AR adds computer-made things to the real world.
- A microcontroller is a tiny one-job computer inside everyday things.
- A microcontroller works in a loop: check a sensor, decide, act.
- A smart device is an everyday object with a small computer and an internet connection.
- Smart devices need strong passwords and updates, like any other computer.`,
    key_points: [
      "Virtual reality (VR) replaces what you see with a computer-made world, using a headset that tracks your head movement.",
      "Augmented reality (AR) keeps you in the real world and adds computer-made things on top of it.",
      "A microcontroller is a tiny, cheap, single-chip computer built to do one simple job, found inside everyday things like microwaves, remotes, and cars.",
      "A microcontroller works in a loop: read a sensor (a part that measures something real), make a decision, act.",
      "A smart device is an everyday object with a small computer and an internet connection; together they are called the Internet of Things.",
      "Every smart device is a small computer on your network, so it needs a strong password and updates.",
    ],
    glossary: [
      { term: "Virtual reality (VR)", meaning: "A headset experience that replaces everything you see with a computer-made world." },
      { term: "Augmented reality (AR)", meaning: "Computer-made things added on top of your view of the real world." },
      { term: "Microcontroller", meaning: "A tiny, cheap computer on one chip that does one simple job over and over." },
      { term: "Sensor", meaning: "A part that measures something real, like temperature, light, or motion." },
      { term: "Smart device", meaning: "An everyday object with a small computer and an internet connection, like a smart doorbell." },
      { term: "Internet of Things (IoT)", meaning: "The name for all the everyday objects that are connected to the internet." },
    ],
    questions: [
      {
        key: "q1",
        prompt: "An app uses your phone's camera to show how a new couch would look in your real living room. What is that, and how can you tell?",
        options: [
          "VR, because the couch is computer-made",
          "VR, because you look at it through a screen",
          "AR, because it adds to a room you still see",
          "AR, because it runs on a phone, not a headset",
        ],
        correct_index: 2,
        explanation: "You still see your real room, and the app adds one computer-made object to it, which is what AR does. The device is not what decides it, because a headset with cameras can do AR too.",
      },
      {
        key: "q2",
        prompt: "A refrigerator beeps when its door has been open for a minute. What is happening inside?",
        options: [
          "A microcontroller checks a door sensor, then acts",
          "A smart device gets a warning over the internet",
          "A VR system tracks where the door has moved",
          "A sensor decides by itself to make the sound",
        ],
        correct_index: 0,
        explanation: "A microcontroller runs the loop: it checks the door sensor, decides a minute has passed, and acts by beeping. The sensor alone is tempting, but a sensor only measures, and the microcontroller does the deciding.",
      },
      {
        key: "q3",
        prompt: "You are setting up a new smart camera at home. Which step matters most for keeping it safe?",
        options: [
          "Keeping the password it came with, for support",
          "Placing it near the router for a strong signal",
          "Unplugging it each time you leave the house",
          "Setting a strong password and updating it",
        ],
        correct_index: 3,
        explanation: "A smart camera is a small computer on your home network, so it needs a strong password and updates like any other computer. Keeping the password it came with is tempting because it is easy, but a strong password of your own is what keeps strangers out of the camera.",
      },
      {
        key: "q4",
        prompt: "A welding school has beginners practice inside a headset before they touch real equipment. Why does VR suit that?",
        options: [
          "It adds labels on top of the real torch",
          "It replaces what they see, so mistakes are free",
          "It connects the torch to the Internet of Things",
          "It uses a microcontroller to guide each weld",
        ],
        correct_index: 1,
        explanation: "VR replaces the real view with a computer-made one, so a beginner can make mistakes that cost nothing. Adding labels on top of a real torch would be AR, and it would still mean using real equipment.",
      },
      {
        key: "q5",
        prompt: "A thermostat is set to 70 degrees, and its sensor reads 72. Following the loop, what does it do next?",
        options: [
          "Turns the heat on, since the numbers differ",
          "Stops checking until someone presses a button",
          "Leaves the heat off and checks again",
          "Raises the setting to match the sensor",
        ],
        correct_index: 2,
        explanation: "The loop is check, decide, act, and 72 is not below 70, so it leaves the heat off and checks again. The numbers being different is not enough to act, because the heat only turns on when the reading is below the setting.",
      },
    ],
  },
];

/* --------------------------------------------------------------------------
 * Authored versions of "How Your Home Gets Online", so the lesson engine can
 * be shown end to end before an AI key is configured. Each one teaches the
 * lesson's key_points in its own style and lens, and ends with the same
 * "Try it" and "Remember this" as the standard version.
 * ------------------------------------------------------------------------ */

export const VARIANTS: SeedVariant[] = [
  {
    lessonKey: "home-gets-online",
    style: "story",
    lens: "sports",
    lens_label: "Sports",
    body: `Dana coaches a youth basketball team. On Friday night the team is in her den, watching game film. Ten minutes in, the video freezes.

In the kitchen, her phone plays the same video fine. So why does one internet connection reach the kitchen and not the den?

## What Dana finds when she follows the cable

Dana starts with what is connected. Her phone, laptop, TV, and game console are linked so they can share information. That is a **network**. She thinks of it as her team. The **internet** is the whole league: millions of networks, connected together.

She follows the cable from the wall and finds three pieces, each with one job.

| Piece | What it is | Its one job |
| --- | --- | --- |
| **ISP** (internet service provider) | The company she pays each month | Runs a line to her home, and her plan sets her top speed |
| **Modem** | The box the ISP's line plugs into | Brings the internet into the home |
| **Router** | The box with the antennas | Shares the connection with every device |

The router is her point guard. It takes the one connection coming in and gets each pass to the right hands. Film goes to the TV, and a text goes to her phone. In some homes the modem and the router are one box, and the two jobs stay the same.

## Why the film froze in the den

Dana finds her router on the floor of a back bedroom, two walls from the den. Each device reaches it in one of two ways.

| | **Wi-Fi** | **Ethernet cable** |
| --- | --- | --- |
| How data travels | Through the air, by radio | Through a wire to the router |
| Speed | Good near the router | Faster and steadier |
| Walls, floors, and distance | Weaken it | Make no difference |
| Best for | Phones, tablets, laptops | TVs, desktops, game consoles |

## What her neighbor's fiber changes

Her neighbor got **fiber**. Older lines are copper wire and carry data as electricity. Fiber lines are thin strands of glass that carry data as flashes of light. Fiber is usually the fastest and steadiest kind of home internet.

**Download** means bringing data in, like the film. **Upload** means sending data out, like posting her own game video. On most fiber plans, upload is as fast as download.

## Worked example: Dana fixes film night

1. She skips the faster plan. Walls and distance weaken Wi-Fi, and a faster plan cannot push the signal through them.
2. She moves the router to a high shelf in the hallway, in the middle of the house.
3. The TV never moves, so she runs an ethernet cable to it.
4. A bigger house, or one with a second floor, would need a **mesh system**. That is two or three small Wi-Fi boxes that work together.

The next Friday, the film plays straight through.

${HOME_TRY_IT}

${HOME_REMEMBER}`,
  },
  {
    lessonKey: "home-gets-online",
    style: "visual",
    lens: "general",
    lens_label: "Everyday life",
    body: `A video call freezes in the back bedroom. In the living room, the same call runs fine.

You pay for one internet connection. So why does it reach one room and not the other?

## The path from the street to your screen

${FENCE}flow
Your device -> Router -> Modem -> ISP's line -> The internet
${FENCE}

Everything you do online travels this path and back.

| Piece | What it is | Its one job |
| --- | --- | --- |
| **Network** | Your connected devices | Lets them share information |
| **Internet** | Millions of networks, connected together | Links your network to everyone else's |
| **ISP** (internet service provider) | The company you pay | Runs a line to your home, and your plan sets your top speed |
| **Modem** | The box the ISP's line plugs into | Brings the internet into your home |
| **Router** | The box your devices connect to | Shares the connection, and sends the right data to the right device |

The modem and the router can be one box or two. The two jobs stay the same.

## How each device reaches the router

${FENCE}flow
Phone -> Wi-Fi -> Router
Laptop -> Wi-Fi -> Router
TV -> Ethernet cable -> Router
Game console -> Ethernet cable -> Router
${FENCE}

| | **Wi-Fi** | **Ethernet cable** |
| --- | --- | --- |
| How data travels | Through the air, by radio | Through a wire to the router |
| Speed | Good near the router | Faster and steadier |
| Walls, floors, and distance | Weaken it | Make no difference |
| Best for | Phones, tablets, laptops | TVs, desktops, game consoles |

## What the line coming in is made of

| | Copper line | **Fiber** line |
| --- | --- | --- |
| Made of | Metal wire | Thin strands of glass |
| Carries data as | Electricity | Flashes of light |
| Speed | Usually slower | Usually the fastest and steadiest |
| Upload speed | Often slower than download | As fast as download, on most plans |

**Download** is data coming in, like a video you watch. **Upload** is data going out, like your side of a video call.

## Worked example: fixing the back bedroom

${FENCE}flow
Router on the floor -> Three walls -> Weak Wi-Fi in the bedroom
${FENCE}

1. Skip the faster plan. Walls and distance weaken Wi-Fi, and a faster plan cannot push the signal through them.
2. Move the router somewhere high and central, like a hallway shelf.
3. The TV never moves, so connect it to the router with an ethernet cable.
4. If a big home, or one with more than one floor, is still weak, add a **mesh system**. That is two or three small Wi-Fi boxes that work together.

${FENCE}flow
Router high and central -> Fewer walls in the way -> Stronger Wi-Fi in the bedroom
${FENCE}

${HOME_TRY_IT}

${HOME_REMEMBER}`,
  },
  {
    lessonKey: "home-gets-online",
    style: "standard",
    lens: "medical",
    lens_label: "Nursing & medical",
    body: `You are taking an online class for license renewal in the back bedroom. The video freezes. In the kitchen, it plays fine.

You pay for one internet connection. So why does it reach one room and not the other?

## The path from the street to your screen

On a hospital unit, the bedside monitors and badge readers are linked so they can share information. That is a **network**. Your home has one too: phone, laptop, TV, and game console.

The **internet** is millions of networks connected together, like every unit and clinic in a health system.

Three pieces bring it into your home, and each has one job.

| Piece | What it is | Its one job |
| --- | --- | --- |
| **ISP** (internet service provider) | The company you pay | Runs a line to your home, and your plan sets your top speed |
| **Modem** | The box the ISP's line plugs into | Brings the internet into your home |
| **Router** | The box your devices connect to | Shares the connection with every device |

In many homes, one box is both modem and router. The two jobs stay the same.

## What the router actually does

The router shares one connection with every device. It works like a charge nurse. Everything that comes in gets sent to the right room, so your class does not end up on the TV.

Each device reaches it in one of two ways.

| | **Wi-Fi** | **Ethernet cable** |
| --- | --- | --- |
| How data travels | Through the air, by radio | Through a wire to the router |
| Speed | Good near the router | Faster and steadier |
| Walls, floors, and distance | Weaken it | Make no difference |
| Best for | Phones, tablets, laptops | TVs, desktops, game consoles |
| On a unit | Like wireless telemetry, which can drop in spots | Like a hardwired bedside monitor |

## What fiber changes

Older lines are copper wire and carry data as electricity. **Fiber** lines are thin strands of glass that carry data as flashes of light. A fiber-optic scope works the same way. Fiber is usually the fastest and steadiest kind of home internet.

**Download** means bringing data in, like the class video. **Upload** means sending data out, like your side of a telehealth visit. On most fiber plans, upload is as fast as download.

## Worked example: fixing the back bedroom

1. Find the router. It is on the floor behind the living room TV, three walls from the bedroom.
2. Skip the faster plan. Walls and distance weaken Wi-Fi, and a faster plan cannot push the signal through them.
3. Move the router somewhere high and central.
4. The TV never moves, so connect it to the router with an ethernet cable.
5. If a big home, or one with more than one floor, is still weak, add a **mesh system**. That is two or three small Wi-Fi boxes that work together.

${HOME_TRY_IT}

${HOME_REMEMBER}`,
  },
];
