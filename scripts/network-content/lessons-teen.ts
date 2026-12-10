// Teen versions of the shared library lessons that Tech Ready Youth uses.
//
// The library lessons are audience-neutral, and several lean on adult examples
// (a landlord, a bank, a bill). A learner under 18 reads these instead, by
// default, with no AI involved: each one is written and reviewed by hand.
//
// Rules for every version here:
//   - Same shape, same sections, same tables, same facts and numbers, same bold
//     key terms as the original lesson. Only the examples and the framing move
//     into a teenager's life: school, games, group chats, streaming, sports, a
//     first job, the family Wi-Fi.
//   - Everything in the original's key_points is still taught, because the
//     lesson quiz is shared with adults. Check the quiz against the text
//     whenever one of these changes.
//   - No brand names beyond the ones the original lesson already uses, no new
//     facts or numbers, and nothing that talks down.
//
// Keyed by the lesson's stable key. The seed stores each one in
// net_lesson_variants as an authored, shared version under the plain style and
// the lens TEEN_STANDARD_LENS ("general~teen"). `npm run check:content` checks
// that every lesson Tech Ready Youth uses has one.

import type { SeedVariant } from "./lessons";
import { DEFAULT_STYLE, TEEN_STANDARD_LABEL, TEEN_STANDARD_LENS } from "../../lib/network/constants";

const FENCE = "```";

export const TEEN_LESSON_BODIES: Record<string, string> = {
  "inside-a-computer": `Your group project is due tomorrow. You have thirty browser tabs open, music playing, and a slideshow half built. The laptop slows to a crawl.

A friend says to ask for a new one with an "8-core processor, 16 GB RAM, 512 GB SSD." Which of those numbers would actually help?

## The three parts that do most of the work

Every laptop, desktop, phone, and game console is built around the same three parts.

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

> Memory works like your desk during homework. A bigger desk lets you spread out more books at once without stopping to clear space.

When memory fills up, the computer slows down, because it keeps shuffling things on and off the desk. Memory also empties when the power goes off. That is why unsaved work is lost in a crash.

**Storage** keeps things when the power is off. Saving a file copies it from memory into storage. Storage comes in two kinds.

| | Hard drive (HDD) | SSD (solid-state drive) |
| --- | --- | --- |
| How it holds data | Spinning metal disks | Chips with no moving parts |
| Speed | Slower | Much faster |
| If dropped | Can break | Tougher |
| Where you find it | Older computers, big backup drives | Most new computers, all phones |

Memory and storage are both measured in gigabytes (GB), so people mix them up. They are different parts with different jobs.

## Worked example: reading a laptop's specs

A listing for a laptop says: **8-core processor, 8 GB RAM, 256 GB SSD.**

1. "8-core processor" is the CPU. It can work on eight jobs at once.
2. "8 GB RAM" is memory, the workspace for whatever is open.
3. "256 GB SSD" is storage, on the fast kind of drive.
4. Now the slow laptop with thirty tabs. Open tabs sit in memory, so more RAM is the number that helps. A bigger SSD only holds more files, such as games, photos, and videos.

## Try it

1. On a phone, open Settings and search for "storage." You should see how many GB are used out of the total.
2. On a Windows or Mac computer, open Settings and search for "about." You should see the processor's name and the amount of memory.
3. On the same computer, search Settings for "storage." That number should be many times bigger than the memory number.

No device handy? Find the three numbers on a laptop box, a console box, or a display label in a store.

## Remember this

- The CPU does the thinking, and its cores let it work on several jobs at once.
- The GPU draws the picture on the screen, which is why games depend on it.
- Memory (RAM) holds what is open right now, and it empties when the power goes off.
- Storage keeps your files with the power off, and an SSD is faster and tougher than a hard drive.
- Memory and storage are both measured in GB, but they are different parts.`,

  "hardware-and-software": `Your phone asks to install an update. You tap "Remind me later," the same as yesterday. Meanwhile the app you use for your group chat keeps freezing, and you wonder if the phone is wearing out.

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

You know some by name: Windows on most PCs, macOS on Apple computers, iOS on iPhones, Android on most other phones, and ChromeOS on Chromebooks, like the ones many schools hand out.

An **app** (also called a program) is software built for one kind of job, like a web browser, a camera, or a game. Apps are written for a specific operating system. That is why an iPhone app will not install on an Android phone unless the company made a version for both.

## Why updates keep showing up

Software is never really finished. Companies keep finding mistakes, called **bugs**, and weak spots that criminals could use to break in. An **update** is a new version that fixes those problems and sometimes adds features.

Stolen passwords and fake messages are the most common ways criminals get in. Out-of-date software is another common one, because it has weak spots that an update already fixed. Turning on automatic updates is one of the easiest ways to keep a device safe.

## Worked example: the camera app that shows a black screen

You open the camera to take a picture of the homework on the board. The screen is black.

1. Ask what changed. The phone was not dropped and did not get wet, so nothing points to hardware yet.
2. Test the same hardware in a different app. Open a video-call app. The camera works there, so the camera itself is fine. The problem is in the first app, which makes it a software problem.
3. Close the app fully and open it again. If it is still black, restart the phone.
4. If it is still black, update the app. If that fails, delete it and install it again.

If the camera had been black in every app, that would point to hardware and a repair.

## Try it

1. On a phone or computer, open Settings and search for "update."
2. You should see the name of your operating system with a version number after it.
3. On the same screen, look for an update that is waiting and for a switch marked automatic updates. If the device is yours, turn that switch on. If it belongs to your school or your family, ask first.

No device handy? Ask someone which operating system their phone runs, and when it last updated.

## Remember this

- Hardware is what you can touch, and software is the instructions that run it.
- The operating system manages the whole device and lets apps take turns using the hardware.
- An app is built for one kind of job and for one operating system.
- Updates fix bugs and close weak spots, so turn on automatic updates.
- A hardware problem needs a repair, but a software problem often clears with a restart, an update, or a reinstall.`,

  "screens-printers-peripherals": `It is the night before an essay is due, and your teacher wants it on paper. You press Print. The printer sits there, silent, and the computer says the job is "waiting."

How does a computer connect to the gear around it, and what do you check when a connection fails?

## How a screen makes a picture

The **display** (the screen or monitor) shows the computer's work. Its picture is made of tiny dots called **pixels**. **Resolution** is the number of pixels, written as how many across by how many down. More pixels on the same size screen means a sharper picture.

| Name | Pixels across and down | Total pixels |
| --- | --- | --- |
| Full HD (1080p) | 1,920 × 1,080 | About 2 million |
| 4K | 3,840 × 2,160 | About 8 million |

So 4K has four times as many pixels as Full HD.

## What counts as input and output

A **peripheral** is any device you add to a computer to give it a new ability. A streaming or gaming setup is mostly peripherals.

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

The same order works for any gear, from a headset to a second monitor: power first, then the connection, then a restart. For Bluetooth gear, pair it again.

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

  "home-gets-online": `You are in an online match in your bedroom. The screen freezes, then the game drops you. In the living room, the same game runs fine.

Your home has one internet connection. So why does it reach one room and not the other?

## The path from the street to your screen

Your phone, laptop, TV, and game console are connected so they can share information. That group is a **network**. The **internet** is millions of networks around the world, connected together.

Three pieces bring the internet into your home, and each has one job.

| Piece | What it is | Its one job |
| --- | --- | --- |
| **ISP** (internet service provider) | The company your family pays, such as Spectrum, AT&T, or Xfinity | Runs a line to your home, and the plan sets your top speed |
| **Modem** | The box the ISP's line plugs into | Brings the internet into your home |
| **Router** | The box your devices connect to | Shares the connection with every device |

Many homes have one box that is both the modem and the router. The two jobs stay the same.

## What the router actually does

The router takes one connection and shares it with every device. It also keeps track of which device asked for what, so your match does not end up on the TV.

Each device reaches the router in one of two ways.

| | **Wi-Fi** | **Ethernet cable** |
| --- | --- | --- |
| How data travels | Through the air, by radio | Through a wire to the router |
| Speed | Good near the router | Faster and steadier |
| Walls, floors, and distance | Weaken it | Make no difference |
| Best for | Phones, tablets, laptops | TVs, desktops, game consoles |

## What fiber changes

Older lines are copper wire and carry data as electricity. **Fiber** lines are thin strands of glass that carry data as flashes of light. Fiber is usually the fastest and steadiest kind of home internet.

**Download** means bringing data in, like a video you watch. **Upload** means sending data out, like a clip you post or your side of a video call. On most fiber plans, upload is as fast as download.

## Worked example: fixing your bedroom

1. Find the router. It is on the floor behind the living room TV, three walls from your bedroom.
2. Do not ask for a faster plan yet. Walls and distance weaken Wi-Fi, and a faster plan cannot push the signal through them.
3. Ask the adult who runs the Wi-Fi about moving the router somewhere high and central, like a hallway shelf.
4. The console never moves, so connect it to the router with an ethernet cable.
5. If a big home, or one with more than one floor, is still weak, the fix is a **mesh system**. That is two or three small Wi-Fi boxes that work together.

## Try it

1. Find the router at home, the box your Wi-Fi comes from. Notice whether it sits high or low, central or off in a corner.
2. Stand next to it with a phone on Wi-Fi. Look at the Wi-Fi symbol at the top of the screen. It should be full.
3. Walk to the farthest room and close the door. The symbol will probably lose a bar or two.

No device handy? Ask whoever pays the internet bill which company the ISP is, and whether the home has one box or two.

## Remember this

- The ISP sells the connection, the modem brings it into your home, and the router shares it with each device.
- Wi-Fi is handy but fades through walls and distance, and an ethernet cable is faster and steadier.
- Fix a weak room by moving the router high and central before anyone pays for a faster plan.
- Fiber carries data as light through glass and is usually the fastest kind of home internet.`,

  "internet-speed": `Your family's plan says 500 Mbps, and a speed test agrees. But your match still lags whenever someone starts a download, and posting one video takes ten minutes.

The plan is not lying. It is showing you one number out of three. What are the other two, and which one is causing the trouble?

## Three numbers, not one

| Number | What it measures | You notice it when |
| --- | --- | --- |
| **Download** | How fast data comes to you, in Mbps | A show buffers, or a game takes hours to install |
| **Upload** | How fast data leaves you, in Mbps | Posting a video is slow, or you look blurry on a call |
| **Latency**, also called **ping** | How long a small message takes to go out and come back, in ms | A game or a call reacts late |

**Mbps** means megabits per second. A **millisecond** (ms) is a thousandth of a second. For download and upload, higher is better. For latency, lower is better. Under about 50 ms feels instant. Over about 150 ms, you notice.

Many home plans give far more download than upload, because most people take in more than they send. A plan might be 500 down and 20 up. That gap matters if you post videos, live stream, or spend a lot of time on video calls.

## Worked example: how long will this download take

Plans are sold in megabits. Files are measured in megabytes (MB) and gigabytes (GB). One **byte** is eight **bits**, so the first step is always to divide by eight.

Say the plan at home is 200 Mbps and a new game is 50 GB.

1. Divide the plan speed by eight: 200 ÷ 8 = 25 megabytes each second.
2. Turn the game into megabytes: 50 GB is about 50,000 MB.
3. Divide the size by the speed: 50,000 ÷ 25 = 2,000 seconds.
4. That is about 33 minutes.

Real downloads run a little slower than the plan's number, so allow some extra time.

## Why a fast plan can still lag

Everything in a home shares one connection. A live stream or a video call needs a steady amount every second. A 1080p live stream sends about 6 Mbps, so it needs about 8 Mbps of upload to stay steady. A big download or upload is different. It takes all it can get until it finishes.

When a big transfer fills the line, every other message waits behind it. Your speed looks fine, but your latency jumps. That wait is **lag**.

A faster plan often does not fix lag, because the big transfer fills that too. Pausing the transfer, or running it overnight, does. So before a match, ask whether a big download can wait.

## Try it

1. Connect to Wi-Fi and open a free speed test, such as [speedtest.net](https://www.speedtest.net). Start the test.
2. Write down three numbers: download, upload, and ping.
3. Divide your download number by eight. That is about how many megabytes you can pull down each second.
4. Start a video on another device and run the test again. See which number changed most.

No device handy? Find an ad for an internet plan, or ask to see the bill at home. Look for the speed, and check whether it lists upload at all.

## Remember this

- Download is data coming to you, and upload is data leaving you.
- Plans are sold in megabits per second, so divide by eight to get megabytes per second.
- Many plans have far less upload than download, which matters for posting, streaming, and video calls.
- Latency, or ping, is delay measured in milliseconds, and it is not the same thing as speed.
- A big transfer that fills the line makes everything else wait, and pausing it fixes lag when a bigger plan may not.`,

  "addresses-and-tunnels": `Three people in one home stream three different shows on one connection. Nobody gets the wrong show.

At a coffee shop, you join the free Wi-Fi and open your bank's app to see if your first paycheck arrived. How does data find the one right device, and who can read it on the way?

## How data finds your device

Every device on a network has an **IP address**, a number that says where to deliver information. One looks like 192.168.1.24. When your phone joins Wi-Fi, the router hands it one.

| | Public IP address | Private IP address |
| --- | --- | --- |
| Who gives it out | Your ISP | Your router |
| Who can see it | The rest of the internet | Only devices in your home |

Data arrives at the home's one public address. The router passes it to the private address of the device that asked.

Data travels in small chunks called **packets**. Each is labeled with where it is going, and they are put back together on arrival.

## How a name becomes a number

Websites have IP addresses too, but people use names. **DNS** (the domain name system) turns the name you type into the number computers need. It works like the contacts list on a phone: you tap a friend's name, and the phone looks up the number.

When a browser cannot find a site, this lookup has often failed and the site is fine.

## What HTTPS already hides

**Encryption** means scrambling data so only the right party can read it. On the web it is called **HTTPS**, and most sites and apps use it. Look for "https" at the start of an address, or a padlock in some browsers.

With HTTPS, other people on the same Wi-Fi mostly cannot read your password. The network can still see which sites you connect to.

On public Wi-Fi, the bigger risks are fakes: a network with a name close to the real one, or a copy of a sign-in page you trust, like your bank's or your school's. A padlock means the connection is private. It does not prove the site is real.

## What a VPN adds

A **VPN** (virtual private network) builds a private tunnel from your device to a computer run by a VPN company or an employer. Everything travels through it scrambled, so the network you are on cannot see which sites you visit.

A VPN is one more layer. It is not what makes banking safe, and it cannot stop you from typing a password into a fake site.

## Worked example: checking your paycheck at the coffee shop

1. Join the right network. Ask staff for its exact name.
2. Open the bank's own app, or type its address yourself. Do not follow a link.
3. HTTPS does its job. The Wi-Fi's owner sees that you reached your bank, and nothing inside.
4. Turn on a VPN, and the owner sees only a connection to the VPN. The VPN company now sees which sites you visit, so pick one you trust.

The same steps work for a school account, a game account, or email.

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

  "satellites-space-internet": `A campsite deep in the mountains. A boat far from shore. A town where a storm just tore down the lines. None of them has an internet cable, yet someone there is on a video call with friends.

Their signal goes up instead of down. So how does a dish reach the internet through space, and why do some connections feel quick and others slow?

## How your data gets to space and back

**Satellite internet** uses radio signals instead of a cable in the ground. The trip has three stops.

1. A **dish** at your home sends your data up to a **satellite**, a machine circling Earth.
2. The satellite passes it down to a **ground station**, a large dish that is plugged into the rest of the internet.
3. The answer comes back the same way.

The dish needs a clear view of the sky. Trees, buildings, and heavy rain or snow can weaken the signal.

## Two heights, two kinds of service

The path a satellite follows around Earth is its **orbit**. Height is the big difference between services.

| Compare | Low orbit | High orbit |
| --- | --- | --- |
| Height above Earth | About 550 km | About 35,786 km |
| Time to circle Earth | About 95 minutes | One day, matching Earth's spin |
| What the dish does | Hands your connection from one satellite to the next | Points at one spot and stays there |
| Satellites needed | Thousands | A few |
| Usual delay | About 25 to 50 ms | Over half a second |

High orbit is not just the old way. It is a different orbit, still in use. One satellite covers a huge area, so it carries TV, weather pictures, and wide-area internet.

## Worked example: where the delay comes from

Signals travel at the speed of light, about 300,000 km every second. The wait for a reply is called **latency**. It is measured in **milliseconds** (ms), thousandths of a second. In a game, you see it as ping.

Say you tap a link over a high orbit satellite.

1. Your request goes up 35,786 km and down 35,786 km. That is about 71,600 km.
2. The answer makes the same trip back. The total is about 143,000 km.
3. Divide by 300,000 km per second. You get about 0.48 seconds, or 480 ms.
4. Equipment on the ground adds more, so the real delay is usually over 600 ms.

Now low orbit. Four trips of 550 km is 2,200 km, which takes about 7 ms. Ground equipment and longer paths bring the real figure to about 25 to 50 ms.

Half a second is easy to notice on a call, and it makes fast games hard. It barely matters for a movie.

## Try it

1. Open a satellite internet coverage map, such as [starlink.com/map](https://www.starlink.com/map), and find where you live. Areas are marked by status, such as available or waitlist.
2. Run a free internet speed test on your current connection. Find the number labeled ping or latency.
3. Compare your number with 25 to 50 ms for low orbit and 600 ms for high orbit.

No device handy? Step outside and look up. Count the things that would block a dish's view of the sky from your roof, your yard, or your school's field.

## Remember this

- Satellite internet sends your data from a dish to a satellite, then down to a ground station plugged into the internet.
- Low orbit satellites fly about 550 km up and move fast, so a network needs thousands of them.
- High orbit satellites sit about 35,786 km up, stay over one spot, and still carry TV and weather.
- Delay is called latency: about 25 to 50 ms on low orbit, over half a second on high orbit.
- A dish needs a clear view of the sky.`,

  "data-centers": `You are at a lake with friends, and your phone slips off the dock. A week later you sign in on a new one, and every photo is there. They were never only on your phone.

People say the photos were "in the cloud." But a photo has to sit on a real machine somewhere. Where is that machine, and what keeps it running when the power goes out?

## The cloud is a building full of computers

A **data center** is a building made to hold **servers**. A server is a computer whose job is to store things or do work for other computers. It has no screen or keyboard. People reach it over the network.

Servers slide into tall metal frames called **racks**, which stand in long rows. "The cloud" means someone else's servers, in a building like this, doing work for you. Your photos, your school documents, and the shows you stream all sit on servers like these.

People keep it running day and night. Technicians install servers and swap failed parts. Other crews look after power, cooling, and security.

## What a data center has to get right

| Need | What could go wrong | How the building handles it |
| --- | --- | --- |
| Cooling | Servers turn nearly all their power into heat, and hot servers slow down or shut off | Cool air is fed to the front of the racks, the **cold aisle**. Hot air is pulled away from the back, the **hot aisle** |
| Power | A blackout would switch every server off | Batteries take over at once, then generators |
| Connection | A cut line would leave the servers unreachable | Several internet providers run lines into the building |
| Security | Someone could walk out with data | Fences, guards, cameras, and locked doors that record who enters |

One rule sits behind every row: **redundancy**, a spare for anything that could fail.

## Worked example: the power goes out

A storm cuts the power company's line to a data center.

1. At once, a **UPS** (uninterruptible power supply) carries the load. It is a large bank of batteries that is always connected, so the servers never notice.
2. Within seconds, backup **generators** start on their own. They are large engines that usually burn diesel.
3. Within about a minute, the generators take over from the batteries. Stored fuel can run them for hours or days.
4. When the power company's line is steady again, the building switches back.

The batteries only need to last a few minutes. Their job is to cover the gap.

## Why your files have a twin

Redundancy protects your files too. Cloud companies keep **backup copies** in a second data center, in a different building and often a different region. A fire or flood can take out one building. It is very unlikely to hit both.

## Try it

1. Open a cloud photo app and scroll back to a photo from months ago.
2. Turn on airplane mode and tap it. It should fail to open or look blurry. The full photo is on a server.
3. Turn airplane mode off. The photo loads from a data center.
4. Open a public list of data center sites, such as [datacenters.google/locations](https://datacenters.google/locations). Find the one nearest you.

No device handy? Picture your school in a blackout. List what must stay on, and what would do the job of the UPS and generators.

## Remember this

- The cloud is someone else's servers, in a building called a data center.
- Servers make heat, so cool air goes in the front of the racks and hot air comes out the back.
- When power fails, UPS batteries carry the load at once and generators take over soon after.
- Redundancy means keeping a spare for anything that could fail.
- Cloud companies keep a backup copy of your data in a different building, often a different region.`,

  "what-the-cloud-is": `You hold up your phone to record the last play of the game. It says "Storage almost full." It offers to move your photos "to the cloud" for a few dollars a month.

Where would the photos actually go?

## Where the cloud actually is

**The cloud** means computers owned by someone else that you use over the internet. Nothing floats. Your photos sit on a **server**, a computer whose job is to store things or do work for other computers.

Thousands of servers fill huge buildings called **data centers**, with backup power, heavy cooling, and guards. Companies like Amazon, Google, and Microsoft own many of them and rent out the space and computing power.

> Using the cloud is like renting a locker. Someone else owns the building and keeps it locked and running. You hold the key.

## What the cloud does for you

| | Cloud storage | Cloud apps |
| --- | --- | --- |
| What lives on the servers | Your files | The program itself |
| Examples | iCloud, Google Drive, OneDrive, Dropbox | Gmail, Netflix, Google Docs, online banking |
| What your device does | Keeps or fetches a copy | Mostly shows the result |

You use a cloud app through a web browser or a small app. That is why a basic school laptop can run one smoothly: the servers do the work, and the laptop mostly shows the result.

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
2. On Saturday you spend the day at a lake with friends, with no signal, and take 40 photos. Nothing can be copied.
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

  "staying-safe-online": `A text arrives: "Your game account will be locked today. Tap here to keep it." You do play that game.

Your thumb is already moving. How do you tell a real message from a trap, and what protects you if you guess wrong?

## How most break-ins really happen

Most break-ins are simple. Someone guesses or steals a password, or tricks a person into handing it over. Four habits block most of them: a long, different password for every account, spotting fake messages, two-step sign-in, and updates.

## Why every account needs its own long password

A strong password is long. Length matters more than odd symbols. Four random words, like "purple-table-rocket-lake," beat "P@ssw0rd!" and are easier to type.

The bigger danger is reuse. Companies get broken into, and the stolen passwords get tried on other sites. One reused password can open your email, your game accounts, and your bank.

A **password manager** is an app that creates passwords, stores them locked up, and fills them in for you. You remember one strong password. Phones and web browsers have one built in.

## Worked example: four signs in the locked-account text

**Phishing** is a fake message made to look real, so you will tap a link, open a file, or give up a password. It comes by email, text, or phone call, with the same signs.

1. Pressure. "Locked today" is written to make you act fast.
2. A link you did not ask for. The text wants you to tap one.
3. A sender that is a little off. It came from a number you do not know. In email, look for addresses like "amaz0n-support."
4. A request for money, gift cards, or codes. The page behind a link like this often asks for one.
So do not tap. Open the game's own app yourself and check your account. A real problem will still be there.

## What a second step adds

**Two-step sign-in** (also called two-factor authentication, or 2FA) means signing in takes your password plus a second thing. A thief who has only your password is stuck.

| Method | What it is | How strong |
| --- | --- | --- |
| Texted code | A code sent to your phone number | Good, and better than nothing |
| Authenticator app | A code made by an app on your phone | Stronger |
| **Passkey** | Signing in with your phone, fingerprint, or face, with no password | Strongest, because a fake page has nothing to steal |

Turn it on for your email first. Email is how every other account resets its password. Never read a code to anyone who calls, texts, or messages you, even if they say they are support staff or a friend. No real company asks for it.

## Why updates matter, and what to do after a slip

**Updates** fix weak spots that criminals have learned to use, so turn on automatic updates.

If something goes wrong, change that password right away, and anywhere else you used it. Turn on two-step sign-in. If money is involved, tell a parent or guardian and call the bank. A slip is common, and telling someone fast is the smart move.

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

  "how-ai-learns": `A message lands in the spam folder of your school email before you ever see it. Nobody at the email company read it. Nobody wrote a rule naming that exact message.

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

The learning stage is called **training**. It works a lot like practice with a coach who checks every rep.

1. Collect examples. Say people label 10,000 emails as "spam" or "not spam." Those labeled examples are the **training data**.
2. Guess. The program reads the first email and guesses "not spam."
3. Check. The label says "spam," so the guess was wrong.
4. Adjust. The program changes itself a tiny bit, so that kind of email leans toward "spam" next time.
5. Repeat, millions of times. Patterns build up: prize offers, urgent warnings, and odd links usually mean spam.

The finished program, holding the patterns it found, is called a **model**.

## Why the examples decide everything

- If the data is missing something, the AI will be bad at it. A voice assistant trained mostly on one accent struggles with others.
- If the data holds unfair patterns, the AI learns those too. That is called **bias**. A hiring tool trained on a company's old hiring decisions can repeat that company's old habits. That matters to anyone applying for a first job.
- If the data is old, the AI does not know what happened after.

## What today's AI can and cannot do

Some AI tools do one job, like a spam filter or a map app. Others do many. One chatbot can write, read a photo, and write computer code.

All of them are built from patterns in examples. None understands or wants things the way a person does, and all of them can be wrong without knowing it. Headlines about AI "taking over" are guesses about the future, and experts disagree about them.

## Try it

1. Open your email and find the spam or junk folder. Read the subject lines only. Do not open the messages or tap any links.
2. Look at five subject lines and notice what they share: prizes, urgent warnings, strange senders. Those are the kinds of patterns the filter learned.
3. Look for one mistake, such as a real message from school sitting in spam. Mark it "Not spam." You should see it move to your inbox, and your label gives the filter one more example.

No device handy? Ask someone about a time autocorrect or voice typing got their words wrong.

## Remember this

- AI is software that does tasks that normally take human thinking.
- Machine learning finds patterns in examples and does not follow rules a person wrote.
- Training means guessing, checking, and adjusting millions of times, and the result is called a model.
- Gaps, bias, or old information in the training data show up in what the AI does.
- Today's AI does not understand or want things like a person does, and it can be wrong without knowing it.`,

  "data-and-databases": `Your coach keeps the team roster in a notes app. With eight players it works. With eighty, the question "Who hasn't paid for the tournament?" means reading every line.

A streaming app answers harder questions about millions of people in under a second. What does it have that the notes app does not?

## From a messy list to a table

**Data** is facts stored so a computer can use them. A note like "Maya, 13, joined in the fall, still owes" is easy for you to read and hard for a computer to search.

A **table** fixes that. Each **row** is one thing, here one player. Each **column** is one fact about every thing.

Each column also has a **data type**: text, number, date, or yes/no. Types matter. A computer can sort real numbers and dates. If someone types "twelve" in an age column, sorting and math break.

## Worked example: three questions, one table

| Name | Age | Joined | Paid |
| --- | --- | --- | --- |
| Amara | 12 | 3/2/2026 | yes |
| Deshawn | 14 | 9/10/2025 | no |
| Luis | 11 | 1/15/2026 | yes |
| Maya | 13 | 9/10/2025 | no |
| Tariq | 12 | 3/20/2026 | yes |

1. Who still owes fees? **Filter** the Paid column to "no." Two rows remain: Deshawn and Maya.
2. Who is the youngest? **Sort** by Age, smallest first. Luis is on top.
3. Which unpaid player is the oldest? Filter Paid to "no," then sort by Age, largest first. Deshawn is on top.

Filtering hides the rows that don't match. Sorting puts rows in order. Neither changes the data.

## What a database adds

A **database** is a set of tables that a program can search, sort, and update quickly and safely, for many people at once.

A precise question to a database is a **query**. In plain words: "Show the name and age of every player who hasn't paid, oldest first." Here it is in **SQL**, the most common query language.

${FENCE}sql
SELECT name, age FROM players WHERE paid = false ORDER BY age DESC;
${FENCE}

Most apps you use are a screen on top of a database. Check a grade, open a game's leaderboard, or track a delivery, and the app runs a query and shows the answer.

| Compare | Spreadsheet | Database |
| --- | --- | --- |
| Best for | One person or a small team, thousands of rows | Apps and large groups, millions of rows |
| Rules for each column | Loose | Strict types |

## Looking after data about people

A roster holds real people's names and ages, so it needs two protections.

A **backup** is a second copy kept somewhere else, so a broken laptop is not the end of the roster. **Permissions** control who can see or change what. The coach sees every row. A player or a parent sees only their own.

## Try it

1. Open any shopping app or site and search for "headphones."
2. Tap Sort and choose price, low to high. The list reorders. It used the price column, a number.
3. Tap Filter and pick one brand or a star rating. The list gets shorter. Say which column that used.

No device handy? Take a store receipt. Each line is a row. Name the columns, and say which type each one is.

## Remember this

- In a table, each row is one thing and each column is one fact about it, with a set type.
- A database is tables that a program can search, sort, and update quickly and safely, for many people at once.
- Most apps are a screen on top of a database, and they ask it precise questions called queries.
- Data about people needs a backup and limits on who can see it.`,

  "how-chatbots-answer": `You ask a chatbot for a quote for your essay. It gives you a perfect one, with the author's name and the year. Later you search for it, and the quote does not exist anywhere.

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
2. Be specific: "Write a short, polite email asking the school office to fix my locker this week. It will not lock." Now you could send it.
3. Give background: "I already reported it on the 3rd and the 10th." The email now mentions both dates.
4. Follow up: "Shorter, and a little firmer." Treat it as a conversation and keep adjusting.

## When to check, and what to keep out

Use a chatbot freely for drafts, ideas, summaries, and explanations, within your school's rules. Before you rely on an answer about your health, your money, or a legal question, check it against a source you trust. Do the same for anything you will repeat as fact, like a number in a school paper.

What you type is sent to the company's computers. Do not paste in passwords, Social Security numbers, or other people's private details. That includes a friend's name, address, or screenshots of a private chat.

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

  "how-software-is-made": `You tap "Order" in a food app after practice. It takes the payment, tells the restaurant, and starts a tracker. Nobody is watching your order.

Someone decided ahead of time exactly what should happen, step by step. How do you write instructions clear enough for a machine to follow?

## A program is a list of exact steps

A **program** is a list of exact steps for a computer. **Code** is those steps written in a programming language, a language strict enough for a computer to run. A computer does not guess what you meant. It does each step as written, in order.

Different languages suit different jobs: Python for data and automation, JavaScript for web pages that respond to clicks, SQL for questions to a database, Swift for iPhone apps.

Most code is built from four blocks.

| Block | What it does | Everyday version |
| --- | --- | --- |
| **Variable** | Holds a value that can change, under a name | The score on a scoreboard |
| **If/else** | Makes a decision | If it rains, take the bus. Else, walk |
| **Loop** | Repeats steps | Check every seat on the bus |
| **Function** | Packages steps under one name, to reuse | "Make a sandwich" |

## Worked example: count the high scores

Your coach wants to know how many players scored over 100. First, the steps in plain words.

1. Start a count at 0.
2. Look at each score, one at a time.
3. If the score is over 100, add 1 to the count.
4. When no scores are left, show the count.

Here are the same steps in the language Python.

${FENCE}python
def count_over(scores, limit):
    count = 0
    for score in scores:
        if score > limit:
            count = count + 1
    return count

scores = [120, 85, 100, 140, 99]
print(count_over(scores, 100))
${FENCE}

Here \`count\` is a variable, \`for\` starts the loop, \`if\` makes the decision, and \`count_over\` is a function. The program shows 2.

## Why bugs happen

The coach expected 3. One player scored exactly 100, and the coach meant "100 or more." The code says "over 100." The computer did what it was told, not what was meant.

A mistake like that is a **bug**. Finding and fixing it is **debugging**. You run the program, compare what you got with what you expected, and trace the steps to where they differ. Here the fix is one symbol: change \`>\` to \`>=\`.

## From idea to update

${FENCE}flow
Idea -> Plan -> Code -> Test -> Release -> Update
${FENCE}

Teams plan before they code. Testing means trying to break the program before users do. After release, updates fix bugs and add features. The patch notes for a game you play are a list of those fixes and features.

AI coding tools can write code from a plain request. A person still has to say exactly what is wanted, read the code, and test it. An unclear request gets the wrong program, like the coach's "over 100."

## Try it

1. Open a free Python sandbox that needs no account, such as [Programiz's online Python editor](https://www.programiz.com/python-programming/online-compiler).
2. Clear the box, paste in the program above, and press Run. You should see 2.
3. Change \`>\` to \`>=\` and press Run again. You should see 3. You just fixed a bug.

No device handy? Write exact steps for making a sandwich. Ask someone to follow them word for word, and watch where your steps fall short.

## Remember this

- A program is a list of exact steps, and code is those steps written in a language a computer can run.
- Most code is built from variables, if/else decisions, loops, and functions.
- A computer does what you said, not what you meant, and that gap is where bugs come from.
- AI tools can write code, but a person still has to say what is wanted, read it, and test it.`,

  "new-tech-around-you": `A football game on TV shows a yellow line across the field. The players run right over it. The line is not painted on the grass, and nobody in the stadium can see it.

At home, the heat clicks on by itself when your room gets cold. How do computers add things to what you see, and how did they end up inside ordinary objects?

## How VR and AR change what you see

| | Virtual reality (VR) | Augmented reality (AR) |
| --- | --- | --- |
| What you see | A world made entirely by a computer | The real world, with computer-made things added |
| What you use | A headset that covers your eyes | A phone, glasses, or a headset with cameras |
| Examples | Games, and practice for pilots, surgeons, and welders | Face filters, a couch shown in your room before you buy it, the yellow first-down line |

In a VR headset, sensors track how your head moves, and the picture moves with you. That is why it feels like standing in another place. Practice in VR is useful because a mistake there costs nothing.

VR replaces what you see. AR adds to what you see. A face filter in a camera app is AR: your real face, with something added.

## What a microcontroller is

A **microcontroller** is a tiny, cheap computer on a single chip, built to do one simple job over and over. It has a small processor, a little memory, and connections for buttons, lights, sensors, and motors.

Microcontrollers are in almost everything with a button or a beep: the microwave, the washing machine, the TV remote, a car's power windows. A modern car has dozens. Small boards like an Arduino or a Raspberry Pi Pico let you program one yourself.

## Worked example: one loop inside a thermostat

A microcontroller repeats one loop: check a **sensor**, decide, act. A sensor is a part that measures something real, like temperature, light, or motion.

1. Someone at home sets the thermostat to 68 degrees.
2. Check. The sensor reads 66.
3. Decide. 66 is below 68.
4. Act. The heat turns on.
5. Check again. When the sensor reads 68, the heat turns off.

The loop never stops.

## What makes a device "smart"

Add a small computer and an internet connection to an everyday object, and you have a **smart device**. A smart doorbell sends video to your phone. A smart plug lets you turn off a lamp from across town. A fitness watch counts your steps and sends them to an app.

All of these connected objects together are called the **Internet of Things**, or IoT.

Every smart device is a small computer on your home network. Give it a strong password and keep it updated. Think about what it can see or hear before it goes in your room.

## Try it

1. On a phone, open a camera app that has filters or effects. Pick one that adds something to your face or to the room. (An iPhone also has a built-in AR app called Measure.)
2. Move the phone slowly. The added object should stay stuck to the real thing. That is AR: the real view, with something added.
3. Now look around the room. Find three things with a button or a beep that are not phones or computers. Each one has a microcontroller inside.

No device handy? Do step 3 in a kitchen or a classroom, and say what each thing checks before it acts.

## Remember this

- VR replaces what you see with a computer-made world, and AR adds computer-made things to the real world.
- A microcontroller is a tiny one-job computer inside everyday things.
- A microcontroller works in a loop: check a sensor, decide, act.
- A smart device is an everyday object with a small computer and an internet connection.
- Smart devices need strong passwords and updates, like any other computer.`,

  "robots-sense-move": `A robot vacuum rolls toward the top of the stairs at home. It reaches the edge, stops, turns, and keeps cleaning. Nobody is steering it.

Something told it the floor was gone. Something decided to turn. Something turned the wheels. What are those three things, and how do they work together so quickly?

## Three parts every robot has

A **robot** is a machine that notices what is around it, decides what to do, and does it on its own.

| Part | Its job | Examples |
| --- | --- | --- |
| **Sensor** | Measures something in the real world and turns it into a number | A bump switch, a distance sensor aimed at a wall or at the floor, a camera |
| **Controller** | A small computer that runs a program, reads the sensors, and decides | A microcontroller, which is a computer on one chip |
| **Actuator** | Makes something happen in the real world | Motors, grippers, lights, speakers |

A remote-control car has motors, but a person does all the deciding, so it is not a robot.

Most actuators are motors. A plain motor spins for as long as it has power. A **servo motor** turns to an exact position and holds it, which suits steering or a joint in a robot arm.

## The loop: sense, think, act

A robot does not make one big plan and follow it blindly. It reads its sensors, decides, and moves a little. Then it does all of that again, many times every second. Each correction is tiny, so the movement looks smooth.

You do the same thing when you ride a bike or dribble a ball. You never stop making small corrections.

## Worked example: following a line of tape

A small robot, the kind a school robotics team might build, has two line sensors underneath, one left and one right. Each shines light at the floor and measures what bounces back. Dark tape reflects less than a light floor.

1. **Sense.** The left sensor reads dark and the right reads light. The tape is now under the left sensor.
2. **Think.** The program has a rule: if the left sensor sees dark, steer left.
3. **Act.** The right wheel speeds up a little, and the robot turns left.
4. **Sense again.** Both sensors read light. The tape is back between them, so the robot drives straight.

## Rules, learning, and who is in charge

Many robots run on simple rules that a person wrote, like the one above. Rules are predictable and easy to test.

Some jobs are too messy for rules, such as telling a sock from a cable in a camera picture. For those, robots use **machine learning**: training on many examples until the robot can recognize things. Most robots mix the two, and keep simple rules for anything that must never go wrong, like stopping.

A robot only knows what its sensors tell it. A dirty sensor, or a situation nobody planned for, can fool it. So people set the goals, check the work, and keep an **emergency stop** button within reach.

## Try it

1. Turn on auto-rotate and tip a phone on its side. The screen turns. A tilt sensor sensed, a program decided, and the screen acted.
2. Turn on auto-brightness in a bright room. Cover the top edge of the screen with your hand. The screen should dim within a few seconds. That is a light sensor at work.

No device handy? Walk up to an automatic door at a store. Name its sensor, the decision its controller makes, and its actuator.

## Remember this

- A robot needs sensors to notice, a controller to decide, and actuators to act.
- A robot repeats a sense, think, act loop many times a second and makes a small correction each time.
- Simple rules are predictable, and machine learning handles messy jobs like recognizing objects.
- People stay in charge, because a bad reading or an unplanned situation can fool a robot.`,

  "3d-printing": `The battery cover on your TV remote snaps. The company stopped selling that part years ago. A friend from the robotics club says, "Measure it for me. I'll print you one tonight."

By morning there is a new cover, and it fits. How does a file on a computer turn into a solid object you can hold?

## From file to object in three stages

Most ways of making things cut material away from a block. A **3D printer** adds material in thin layers, only where the object needs it.

1. **A 3D model.** This is a file that describes a shape. You design one in **CAD** (computer-aided design) software, or download one that someone shared.
2. **A slicer.** This program cuts the model into hundreds of thin, flat layers and plans the printer's path for each one.
3. **The printer.** The common home and classroom type is called **FDM**. It pushes **filament**, a thin string of plastic, through a hot **nozzle**. The nozzle melts the plastic and draws each layer on a flat **build plate**. Each layer cools and sticks to the one below.

## Three settings that change a print

| Setting | What it is | The trade-off |
| --- | --- | --- |
| **Layer height** | How thick each layer is, often 0.1 to 0.3 mm | Thinner is smoother but slower. Thicker is faster but shows lines |
| **Infill** | The pattern that fills the inside, set as a percentage | More is stronger but uses more plastic and time |
| **Supports** | Temporary scaffolding under parts that stick out | They hold the part up but cost plastic and leave rough spots |

A printer cannot print on air. A part that sticks out sideways is an **overhang**. If it leans out up to about 45 degrees from straight up, it usually prints fine. Past that, it sags unless you add supports or turn the model.

## Worked example: printing a phone stand

You download a model of a phone stand that is 60 mm tall.

1. Pick the layer height. At 0.2 mm the printer makes 60 ÷ 0.2 = 300 layers. At 0.1 mm it makes 600, so the print takes about twice as long.
2. Pick the infill. The stand only holds a phone, so 15 percent is plenty.
3. Check for overhangs. The lip that holds the phone sticks straight out. Lay the stand on its side, so the lip rests on the plate and needs no supports.
4. Slice it. The slicer shows the print time and how much filament it needs.

## Limits and safety

Plastic prints are weakest between layers. Do not trust one where a break could hurt someone, such as a part that holds your weight or keeps a helmet on.

The nozzle runs at around 200 degrees Celsius, about 400 Fahrenheit, and the plate is hot too. Keep your hands clear and let parts cool. Melting plastic gives off fumes, so print in a room with good airflow.

## Try it

1. Open a free model library, such as [printables.com](https://www.printables.com). Search for "phone stand" and open any result.
2. Find the list of files. You should see names ending in .stl or .3mf. Those are 3D model files.
3. Zoom in on a photo of a printed one. Look for the fine lines on its surface. Each line is one layer.

No device handy? Stack ten coins. Slide each one a little to the side of the one below. See how far the stack can lean before it falls.

## Remember this

- A 3D printer builds an object one thin layer at a time.
- A slicer turns a 3D model into layers and paths that the printer can follow.
- Thinner layers look smoother but take longer to print.
- More infill makes a part stronger but uses more plastic and time.
- A printer cannot print on air, so overhangs need supports or a better angle.`,
};

/** The teen versions as seed rows: authored, shared, under the plain style and the teen lens. */
export const TEEN_VARIANTS: SeedVariant[] = Object.entries(TEEN_LESSON_BODIES).map(([lessonKey, body]) => ({
  lessonKey,
  style: DEFAULT_STYLE,
  lens: TEEN_STANDARD_LENS,
  lens_label: TEEN_STANDARD_LABEL,
  body,
}));
