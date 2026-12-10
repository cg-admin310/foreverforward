// Lessons written for Press Start (the esports course). Teen voice from the
// start, so no separate teen version is needed. Same lesson standard as the
// rest of the library (docs/NEW_COURSE.md): hook, three to five teaching
// sections with a worked example, "Try it", "Remember this", 380 to 650 words,
// 4 to 7 key points, a 4 to 8 term glossary and a 5-question quiz.
//
// Facts are kept general and true for most current gaming PCs. No brand
// names for parts; NVIDIA Blackwell is named in the course text only as an
// example of a data center GPU system, because TJ asked for it.

import type { SeedLesson } from "./lessons";

export const INSIDE_A_GAMING_RIG: SeedLesson = {
  key: "inside-a-gaming-rig",
  title: "Inside a Gaming Rig",
  topic: "computers",
  summary: "The parts of a gaming PC, what each one does while a game runs, and why the graphics card matters most.",
  est_minutes: 9,
  body: `Two gaming PCs sit side by side in a store. Same game on both screens. One looks smooth and sharp. The other stutters every time the action gets busy. The price tags are $700 apart, and the reason is inside the box.

## Every part has a job

A gaming PC is a team. When one part can't keep up, the whole game feels it.

| Part | Its job in a game |
| --- | --- |
| **CPU** (processor) | Runs the game's rules: where everyone is, what hits what, what happens next |
| **GPU** (graphics card) | Draws every picture you see |
| **RAM** (memory) | Holds the level, the sounds and everything else the game has loaded right now |
| **SSD** (storage) | Keeps the game installed and loads it fast |
| **Motherboard** | The main board every part plugs into, so they can talk |
| **PSU** (power supply) | Turns wall power into steady power for each part |
| **Cooling** | Carries heat away so nothing slows down or shuts off |

## Why the GPU matters most for games

A **frame** is one picture. Games draw many frames every second, and that number is the **frame rate**, counted in **FPS** (frames per second). At 60 FPS the GPU draws a new picture every 1/60 of a second.

A **core** is one worker inside a chip. A CPU has a few strong cores. A GPU has **thousands** of small ones working at the same time, which suits drawing millions of dots of color at once.

The GPU also has its own fast memory, called **VRAM**. It holds the **textures**: the images painted onto every wall, face and car in the game. Run out of VRAM and the game stutters, even with plenty of regular RAM.

## Heat is the enemy

Every part that works hard turns power into heat. When a chip gets too hot, it slows itself down to stay safe. That slowdown is called **throttling**, and it feels exactly like lag.

| Cooling | How it works | Good for |
| --- | --- | --- |
| Air cooler | Metal fins pull heat off the chip, and a fan blows it away | Most builds, quiet and simple |
| Liquid cooler | A pump moves liquid from the chip to a radiator, where fans cool it | Hot, high-end chips and small cases |

A thin layer of **thermal paste** sits between the chip and the cooler. It fills tiny gaps so the heat gets across.

## Worked example: the slowdown

The rig runs at 144 FPS, then drops to 40 after twenty minutes of play.

1. It started fast, so the parts are strong enough.
2. It slows down over time, so something is building up. That points to heat.
3. The GPU temperature climbs past its limit, and the GPU throttles.
4. The fix is airflow: clean the dust off the fans, and make sure cool air comes in the front and hot air goes out the back. A faster GPU wouldn't fix it.

## Try it

1. On a Windows PC, press Ctrl + Shift + Esc and open the Performance tab. You should see CPU, Memory, Disk and GPU.
2. Click GPU and look for "Dedicated GPU memory." That's the VRAM.
3. Open a game or a video and watch the GPU graph climb.

No device handy? Find "GPU", "RAM" and "SSD" on a gaming PC listing and say what each one does.

## Remember this

- The CPU runs the game's rules, and the GPU draws every frame you see.
- Frame rate is how many pictures the GPU draws each second, counted in FPS.
- A core is one worker in a chip, and a GPU has thousands of small ones plus its own memory, VRAM, for textures.
- Hot chips slow themselves down, so cooling and airflow protect your frame rate.
- The motherboard connects the parts, and the power supply feeds them steady power.`,
  key_points: [
    "Each part of a gaming PC has a job during a game: the CPU runs the game's rules, the GPU draws the frames, RAM holds what's loaded now, the SSD keeps the game installed, the motherboard connects everything and the power supply feeds steady power.",
    "Frame rate is the number of pictures the GPU draws each second, counted in frames per second (FPS).",
    "A GPU has thousands of small cores working at once, which suits drawing millions of pixels, and its own fast memory called VRAM.",
    "When a chip gets too hot it slows itself down (throttling), which feels like lag, so cooling and airflow protect performance.",
    "An air cooler uses fins and a fan, a liquid cooler pumps liquid to a radiator, and thermal paste helps heat move from the chip to the cooler.",
    "A slowdown that builds up over time points to heat, and the fix is airflow and cleaning, not a faster part.",
  ],
  glossary: [
    { term: "GPU (graphics card)", meaning: "The part that draws every frame you see, using thousands of small cores at once." },
    { term: "Frame rate (FPS)", meaning: "How many pictures the GPU draws each second." },
    { term: "VRAM", meaning: "The graphics card's own fast memory, used for textures and images." },
    { term: "Motherboard", meaning: "The main board every other part plugs into so they can talk to each other." },
    { term: "PSU (power supply)", meaning: "The box that turns wall power into steady power for every part." },
    { term: "Throttling", meaning: "A chip slowing itself down because it is too hot." },
    { term: "Thermal paste", meaning: "A thin layer between a chip and its cooler that helps heat move across." },
  ],
  questions: [
    {
      key: "q1",
      prompt: "In a fast shooter, the picture looks choppy even though the game's sound and controls are fine. Which part draws what you see?",
      options: [
        "The CPU",
        "The GPU",
        "The SSD",
        "The PSU",
      ],
      correct_index: 1,
      explanation: "The GPU draws every frame. The CPU is tempting because it runs the game, but its job is the rules and the players, not the pictures.",
    },
    {
      key: "q2",
      prompt: "A rig runs smoothly for ten minutes, then the frame rate keeps dropping the longer you play. What's the most likely cause?",
      options: [
        "The SSD is too small",
        "The internet got slower",
        "The game needs more space",
        "A chip is getting too hot",
      ],
      correct_index: 3,
      explanation: "A slowdown that builds over time points to heat. Hot chips slow themselves down. Storage size doesn't change while you play.",
    },
    {
      key: "q3",
      prompt: "A game stutters when it loads big, detailed textures, even though the PC has lots of regular RAM. What is probably running out?",
      options: [
        "VRAM on the graphics card",
        "Free space on the SSD",
        "Power from the wall plug",
        "Cores on the main CPU",
      ],
      correct_index: 0,
      explanation: "Textures live in the GPU's own memory, VRAM. Plenty of regular RAM doesn't help when the graphics card's memory is full.",
    },
    {
      key: "q4",
      prompt: "What does thermal paste do?",
      options: [
        "Glues the cooler so it can't fall off",
        "Carries power from the PSU to the chip",
        "Helps heat cross from chip to cooler",
        "Keeps the dust out of the case fans",
      ],
      correct_index: 2,
      explanation: "Thermal paste fills the tiny gaps between the chip and the cooler, so heat crosses over. Screws or clips hold the cooler on, not the paste.",
    },
    {
      key: "q5",
      prompt: "Why is a GPU better than a CPU at drawing a game's picture?",
      options: [
        "A few very fast cores work one by one",
        "Thousands of small cores work at once",
        "It stores the whole game on the card",
        "It connects all the other parts together",
      ],
      correct_index: 1,
      explanation: "Drawing a frame means working on millions of pixels at once, and thousands of small cores suit that. A few very fast cores is the CPU's design.",
    },
  ],
};


export const BUILD_A_PC: SeedLesson = {
  key: "build-a-pc",
  title: "Building a PC",
  topic: "computers",
  summary: "The order a gaming PC goes together in, what happens at first boot, and what to check when it won't start.",
  est_minutes: 9,
  body: `A first build can look scary: a bag of screws, a board covered in slots, a graphics card the size of a brick. It's less scary in the right order, and almost every problem has a two-minute fix.

## Build it in the right order

Most of the build happens with the board flat on its box, before it goes in the case.

| Step | What you do | Watch out for |
| --- | --- | --- |
| 1 | Drop the **CPU** into its socket and close the lever | Match the arrow on the chip to the arrow on the socket. Never push |
| 2 | Click the **RAM** into its slots | Use the slots the board's manual names for two sticks |
| 3 | Screw the **M.2 SSD** (a flat stick-shaped drive) onto the board | One small screw holds it flat |
| 4 | Add **thermal paste** and the CPU cooler | Peel the film off the cooler. Pre-applied paste? Add none. If not, a pea-sized dot |
| 5 | Mount the board in the case | It sits on small spacers called **standoffs** |
| 6 | Add the **power supply** and the **GPU** | The GPU goes in the long top slot |
| 7 | Plug in every power cable | The board, the CPU and the GPU each need their own |

## Static and safety

Your body can carry static electricity. A spark you can't even feel can kill a chip. Wear a **static strap** clipped to bare metal on the case, and work with the power cord unplugged. Never open the power supply. It can hold a charge after it's unplugged.

## First boot

The **operating system** is the main software that runs the computer, like Windows. Before it loads, the board runs a quick self-check called **POST**. If it passes, you see the **BIOS** (also called UEFI): the board's own settings screen.

In the BIOS, check three things:

1. All your memory shows up. Two 8 GB sticks should read 16 GB.
2. Your SSD is listed.
3. The CPU temperature sits low with nothing running, around 30 to 50°C. Above 80°C, power off and check the cooler.

A brand-new board may sit on a black screen for a few minutes the first time while it tests its memory. Wait five minutes before you touch anything.

## Worked example: fans spin, black screen

1. Is the monitor plugged into the **graphics card**, not the board's own ports? This is the most common mistake there is.
2. Is every power cable in: the big one to the board, the small one near the CPU, and the graphics card's own plug, pushed in with no gap?
3. Still black? Reseat the RAM. Push it down until both clips snap.
4. Many boards have small lights labeled CPU, DRAM (the RAM), VGA (the graphics card) and BOOT (the drive). The one that stays lit names the part to check.

## Try it

1. Search online for any motherboard's manual and open it.
2. Find the page that shows which slots to use for two sticks of RAM.
3. Find the page that explains the board's debug lights.

No device handy? Draw the board from memory and mark where the CPU, the RAM and the GPU go.

## Remember this

- Build the CPU, RAM, SSD and cooler onto the board before it goes in the case.
- A static strap and an unplugged cord protect the parts, and the power supply always stays closed.
- POST is the board's self-check, and the BIOS is its settings screen before the operating system loads.
- In the BIOS, check that all your memory, your SSD and a low CPU temperature show up.
- A black screen with spinning fans usually means the monitor is on the wrong port, a power cable is out, or the RAM needs reseating.`,
  key_points: [
    "A PC is built in order: CPU, RAM, SSD and cooler go onto the motherboard first, then the board goes into the case, followed by the power supply, the GPU and the power cables.",
    "Static electricity can kill parts, so builders wear a static strap clipped to the case, work unplugged, and never open the power supply.",
    "POST is the board's self-check when you press power, and the BIOS (UEFI) is its settings screen before the operating system loads.",
    "At first boot, check in the BIOS that all the memory and the SSD show up and that the CPU temperature is low.",
    "A black screen with spinning fans usually means the monitor is plugged into the board instead of the graphics card, a power cable is missing, or the RAM needs reseating, and the board's debug lights point to the part to check.",
  ],
  glossary: [
    { term: "Socket", meaning: "The spot on the motherboard where the CPU sits." },
    { term: "Standoffs", meaning: "Small spacers that hold the motherboard off the metal of the case." },
    { term: "Static strap", meaning: "A wrist strap clipped to the case that keeps static from jumping into the parts." },
    { term: "POST", meaning: "The quick self-check a computer runs the moment it powers on." },
    { term: "BIOS (UEFI)", meaning: "The motherboard's own settings screen, before the operating system starts." },
    { term: "Reseat", meaning: "Take a part out and push it back in firmly so it connects properly." },
  ],
  questions: [
    {
      key: "q1",
      prompt: "A new build powers on: fans spin and lights glow, but the monitor says 'no signal.' The monitor cable is plugged into the ports on the back of the motherboard. What's the first fix?",
      options: [
        "Replace the power supply right away",
        "Move the cable to the graphics card",
        "Install the operating system again",
        "Add more thermal paste to the CPU",
      ],
      correct_index: 1,
      explanation: "With a graphics card installed, the picture comes out of the card. Plugging into the board's ports is the most common first-build mistake. The fans and lights prove the power supply is fine.",
    },
    {
      key: "q2",
      prompt: "Why do builders wear a static strap clipped to the case?",
      options: [
        "So the case doesn't get scratched",
        "So the power supply starts faster",
        "So the RAM clicks in more easily",
        "So static can't jump into a part",
      ],
      correct_index: 3,
      explanation: "A spark too small to feel can still kill a chip. The strap keeps you and the case at the same charge, so nothing jumps.",
    },
    {
      key: "q3",
      prompt: "You installed two 8 GB sticks of RAM, but the BIOS shows 8 GB. What should you try first?",
      options: [
        "Reseat the second stick",
        "Buy a much bigger SSD",
        "Update the game you play",
        "Replace the CPU's cooler",
      ],
      correct_index: 0,
      explanation: "When memory is missing, a stick that isn't fully seated is the usual cause. Push it down until both clips snap, and check you used the slots the manual names.",
    },
    {
      key: "q4",
      prompt: "What is POST?",
      options: [
        "The program that streams",
        "The graphics card's cable",
        "The self-check at power-on",
        "A setting for a faster CPU",
      ],
      correct_index: 2,
      explanation: "POST is the power-on self-test. If it passes, you reach the BIOS. If it fails, the board's lights or beeps point to the part.",
    },
    {
      key: "q5",
      prompt: "How much thermal paste goes on the CPU?",
      options: [
        "Enough to cover the board",
        "A pea-sized dot",
        "None. It isn't needed",
        "A whole tube, to be safe",
      ],
      correct_index: 1,
      explanation: "A small dot is enough. The cooler's pressure spreads it into a thin layer, and too much just squeezes out the sides.",
    },
  ],
};

export const INSTALLING_SOFTWARE: SeedLesson = {
  key: "installing-software",
  title: "Installing Software",
  topic: "software",
  summary: "What an install puts on your computer, why drivers and updates matter, and how to install and remove things safely.",
  est_minutes: 8,
  body: `A new rig boots to a fresh Windows desktop and almost nothing else. Every game, launcher and driver it will run still has to be put on, in the right order, from the right places.

## What an install actually does

Installing is more than copying one file. An installer usually:

| It puts | Where | Why |
| --- | --- | --- |
| The program's files | A folder on your storage | So it can run |
| Settings and saves | Your user folder | So it remembers you |
| Shortcuts | The Start menu or desktop | So you can find it |
| Background helpers | Running when the PC starts | Updates, launchers, anti-cheat |

That's why deleting a folder is not the clean way to remove something. Remove games from their **launcher**, the app that installs and starts them. Remove other apps from **Settings → Apps**. Either way, the uninstaller removes the pieces it put everywhere else.

## Drivers: the translators

A **driver** is a small program that lets the operating system talk to one piece of hardware. Windows installs basic drivers on its own, often older ones. The **graphics driver** from the GPU's maker is the current one, and new versions fix problems in new games.

## Updates matter

Updates fix bugs, add features and close security holes that attackers use. On a tournament rig, update everything **before** the event, then pause updates. An update that restarts a PC mid-match is a disaster.

## Install safely

- Get software from the maker's own site or a store you trust.
- Watch for ads made to look like download buttons.
- When Windows asks "Do you want to allow this app to make changes?", that's an **administrator** request. Say yes only to something you meant to install.
- "Free" copies of paid games often come with hidden **malware**: software built to harm your computer or steal from you.

## Worked example: setting up one tournament rig

1. Install the operating system from a USB drive, then run every update.
2. Install the graphics driver from the GPU maker's site.
3. Check free storage. A big game can need 100 GB or more.
4. Install the game launcher, sign in with the event account, and install the tournament game.
5. Pause updates until after the event.

## Try it

1. On a Windows PC, open Settings, then Apps, and sort by size. Find the biggest app.
2. Open Settings, then Windows Update, and see whether anything is waiting. Don't install it on a family or school PC without asking.
3. Search the Start menu for "Device Manager" and open Display adapters. That's your GPU.

No device handy? List the apps on your phone and guess which one takes the most storage.

## Remember this

- An install puts files, settings, shortcuts and background helpers in several places.
- Remove games from their launcher and other apps from Settings, never by deleting a folder.
- A driver lets the system talk to hardware, and the GPU maker's driver is the current one.
- Update before an event, then pause updates during it.
- Download only from the maker or a trusted store, and say yes to admin requests only for things you meant to install.`,
  key_points: [
    "An installer puts the program's files, settings, shortcuts and sometimes background helpers in several places, so games are removed from their launcher and other apps from Settings, not by deleting a folder.",
    "A driver is a small program that lets the operating system talk to a piece of hardware, and the GPU maker's graphics driver is newer than the basic one Windows installs and fixes problems in new games.",
    "Updates fix bugs and close security holes, and on event rigs they are done before the event, then paused during it.",
    "Safe installs come from the maker or a trusted store, and an administrator request should only be accepted for software you meant to install.",
    "Big games can need 100 GB or more, so storage space is checked before installing.",
  ],
  glossary: [
    { term: "Installer", meaning: "The program that sets up new software on a computer." },
    { term: "Driver", meaning: "A small program that lets the operating system talk to one piece of hardware." },
    { term: "Update", meaning: "A new version that fixes bugs, adds features or closes security holes." },
    { term: "Administrator (admin)", meaning: "The level of permission needed to change the whole system, like installing software." },
    { term: "Malware", meaning: "Software made to harm a computer or steal from the person using it." },
    { term: "Launcher", meaning: "An app that installs, updates and starts games." },
  ],
  questions: [
    {
      key: "q1",
      prompt: "A brand-new rig runs a new game badly, even though the GPU is powerful. What should you install first?",
      options: [
        "A second launcher for the game",
        "The GPU maker's graphics driver",
        "A bigger SSD for more space",
        "A new keyboard with less delay",
      ],
      correct_index: 1,
      explanation: "Windows installs a basic driver on its own, often an older one. The GPU maker's current driver brings the fixes and speed for new games.",
    },
    {
      key: "q2",
      prompt: "What's the clean way to remove a game you don't want?",
      options: [
        "Delete the game's folder",
        "Delete its desktop icon",
        "Restart the whole computer",
        "Remove it from its launcher",
      ],
      correct_index: 3,
      explanation: "The installer put pieces in several places. Removing the game from its launcher (or an app from Settings) removes them all. Deleting the folder leaves settings and helpers behind.",
    },
    {
      key: "q3",
      prompt: "It's 20 minutes before the tournament and a rig says an update is ready. What's the best move?",
      options: [
        "Pause it until after the event",
        "Install it now and restart",
        "Uninstall the operating system",
        "Unplug the rig from the network",
      ],
      correct_index: 0,
      explanation: "Updates matter, but one that restarts a rig mid-match ruins the event. Update everything before Game Day, and pause updates during it.",
    },
    {
      key: "q4",
      prompt: "A download site has four big green 'Download' buttons. What should you do?",
      options: [
        "Click the biggest button on the page",
        "Click all four buttons to be safe",
        "Use the maker's site or a trusted store",
        "Turn off antivirus and try again",
      ],
      correct_index: 2,
      explanation: "Fake download buttons are ads, and some install malware. The maker's own site or a trusted store is the safe source.",
    },
    {
      key: "q5",
      prompt: "What does a driver do?",
      options: [
        "Stores your saved games safely",
        "Lets the system talk to hardware",
        "Speeds up your internet plan",
        "Keeps the CPU cool under load",
      ],
      correct_index: 1,
      explanation: "A driver is a translator between the operating system and one piece of hardware, like the GPU or a controller.",
    },
  ],
};

export const IP_ADDRESSES_AND_SUBNETS: SeedLesson = {
  key: "ip-addresses-and-subnets",
  title: "IP Addresses and Subnets",
  topic: "networking",
  summary: "How devices find each other on a local network, what a subnet mask does, and why two rigs sometimes can't see each other.",
  est_minutes: 9,
  body: `Your phone joins the Wi-Fi at a friend's house in two seconds. You never typed an address. Behind that two seconds is the same system that runs a LAN party.

## The pieces of a network

A **LAN** (local area network) is the devices in one place, joined together. A **switch** is a box with a row of ports that joins wired devices into one LAN. A **router** connects one network to another, like your LAN to the internet. A switch only connects devices inside one network.

## Every device has an address

On a network, every device gets an **IP address**: four numbers separated by dots, like 192.168.1.20. Home and event networks use **private** addresses that start with 192.168 or 10. The router is often **192.168.1.1**.

Most devices get their address automatically from the router. That's called **DHCP**. You can also set one by hand, a **static** address. A rig with an address starting 169.254 never got one from the router. Check its cable.

## The subnet mask: who's in your group

A **subnet mask** says which part of the address is the network and which part is the device. The common one is **255.255.255.0**, written for short as **/24**. Both mean the first three numbers are the network.

| Address | Network part | Device part |
| --- | --- | --- |
| 192.168.1.20 /24 | 192.168.1 | 20 |
| 192.168.1.35 /24 | 192.168.1 | 35 |
| 192.168.2.15 /24 | 192.168.2 | 15 |

Devices whose network parts match are on the same **subnet**, and they talk directly. A device on a different subnet can't reach them through a switch alone.

## Proving it with ping

**Ping** sends a tiny message to an address and waits for a reply. A reply means the two devices can reach each other, and it shows the trip time in milliseconds. "Request timed out" means they can't. Windows has a **firewall**, a built-in guard that blocks some incoming messages, pings included. Event rigs are set to allow ping first.

## Worked example: the tenth rig

1. Nine rigs are 192.168.1.11 to 192.168.1.19, mask 255.255.255.0.
2. Rig ten shows 192.168.2.15. Its network part, 192.168.2, doesn't match.
3. Someone typed a static address by hand last week.
4. Fix: switch it back to automatic (DHCP). By hand, use a free 192.168.1 address, the same mask, and the router, 192.168.1.1, as its **gateway**: the way out of the LAN.
5. Ping 192.168.1.11 from rig ten. It replies, and the rig shows up in the lobby.

Two devices with the **same** address cause a conflict, and one of them drops off. Every device needs its own number.

## Separate on purpose

A router can pass messages between its networks, so a different subnet alone isn't a wall. A **guest network** works because the router is set to block guests from the main network: they get the internet and nothing else. That keeps the crowd's phones away from the tournament rigs.

## Try it

1. On a Windows PC, open Command Prompt and type ipconfig. Find the IPv4 address (the IP address) and the subnet mask.
2. Type ping and your "Default Gateway" address, the router. Count the replies.
3. On a phone, open the Wi-Fi network's details and find the IP address.

No device handy? Write three addresses on the same /24 subnet as 192.168.1.1, and one that isn't.

## Remember this

- A switch joins devices into one LAN, and a router connects networks to each other.
- Every device has an IP address, usually handed out by DHCP.
- With a /24 mask, the first three numbers are the network and must match for devices to talk directly.
- Ping proves two devices can reach each other, and every device needs its own address.
- A guest network keeps guests off the rigs because the router blocks them, not because the numbers differ.`,
  key_points: [
    "Every device on a network has an IP address, usually a private one like 192.168.1.20 handed out automatically by the router (DHCP), or set by hand (static).",
    "A subnet mask such as 255.255.255.0 (/24) splits the address into the network part (the first three numbers) and the device part (the last number).",
    "Devices on the same subnet talk to each other directly, while devices on different subnets need a router between them, so a rig with the wrong network part can't see the others.",
    "Ping sends a small message to an address and shows whether a reply comes back and how many milliseconds it took.",
    "Two devices with the same IP address conflict and one drops off, so every device needs its own address.",
    "A switch joins wired devices into one LAN, while a router connects networks; a guest network keeps guests off the rigs because the router is set to block them, not just because their numbers differ.",
  ],
  glossary: [
    { term: "IP address", meaning: "A device's address on a network, written as four numbers like 192.168.1.20." },
    { term: "DHCP", meaning: "The router's way of handing out IP addresses to devices automatically." },
    { term: "Subnet mask", meaning: "The number, like 255.255.255.0, that says which part of an address is the network." },
    { term: "Subnet", meaning: "A group of addresses that share the same network part and can talk directly." },
    { term: "Ping", meaning: "A test that sends a small message to an address and waits for a reply." },
    { term: "Switch", meaning: "A box with a row of ports that joins wired devices into one LAN." },
    { term: "Router", meaning: "The device that connects one network to another, like a LAN to the internet." },
    { term: "IP conflict", meaning: "Two devices set to the same address, so one of them drops off." },
  ],
  questions: [
    {
      key: "q1",
      prompt: "The LAN party rigs are all 192.168.1.x with mask 255.255.255.0. One rig is set to 192.168.2.15. What happens?",
      options: [
        "It joins, just a little slower",
        "It can't reach the others directly",
        "It takes over as the router",
        "It works, since the cable is in",
      ],
      correct_index: 1,
      explanation: "With a /24 mask, the first three numbers must match. 192.168.2 isn't 192.168.1, so the rig is on another subnet. A plugged-in cable isn't enough.",
    },
    {
      key: "q2",
      prompt: "Which address is on the same /24 subnet as 192.168.1.1?",
      options: [
        "192.168.2.1",
        "10.0.0.1",
        "192.169.1.1",
        "192.168.1.50",
      ],
      correct_index: 3,
      explanation: "192.168.1.50 shares the network part, 192.168.1. The others differ in at least one of the first three numbers.",
    },
    {
      key: "q3",
      prompt: "You ping another rig and get 'Request timed out' four times. What does that tell you?",
      options: [
        "They can't reach each other now",
        "They can reach each other fast",
        "The internet plan is too slow",
        "The game needs an update first",
      ],
      correct_index: 0,
      explanation: "No reply means the message never got back. Check the cable, the address and the subnet. A ping on the local network doesn't depend on the internet plan.",
    },
    {
      key: "q4",
      prompt: "Two rigs were both set by hand to 192.168.1.20. What's the likely result?",
      options: [
        "They share the work evenly",
        "Both get double the speed",
        "A conflict: one drops off",
        "Nothing. Addresses repeat",
      ],
      correct_index: 2,
      explanation: "Every device needs its own address on a subnet. Give one a different number, or switch both to DHCP.",
    },
    {
      key: "q5",
      prompt: "Why put guests' phones on a separate guest network or subnet at the tournament?",
      options: [
        "So their phones charge faster",
        "So guests can't reach the rigs",
        "Because phones can't use 192.168",
        "So the stream runs at a higher FPS",
      ],
      correct_index: 1,
      explanation: "The router is set to block the guest network from the main one, so guests get the internet and nothing else. A different subnet alone isn't a wall.",
    },
  ],
};

export const HOW_LIVE_STREAMING_WORKS: SeedLesson = {
  key: "how-live-streaming-works",
  title: "How Live Streaming Works",
  topic: "networking",
  summary: "The path a live stream takes from your rig to viewers, why bitrate has to fit your upload, and how streams stay steady.",
  est_minutes: 9,
  body: `Every big tournament you've watched online went through the same few steps to reach your screen. So will yours.

## The path of a stream

| Stop | What happens |
| --- | --- |
| **Sources** | Game capture, a camera, a mic |
| **Scene** | **OBS**, a free streaming app, puts them together on one screen |
| **Encoder** | Squeezes the video into a stream at a set resolution, frame rate and bitrate |
| **Upload** | Your internet sends it out |
| **Ingest server** | The platform's computer takes it in |
| **Viewers** | The platform sends copies out to everyone watching |

## Bitrate has to fit your upload

**Resolution** is how many rows of dots tall the picture is, like 720p or 1080p. **Bitrate** is how much data the stream sends each second, in megabits per second (Mbps). It has to fit through your **upload**, not your download.

Leave room to spare: use no more than about three quarters of your measured upload. If the bitrate is more than the upload can carry, frames get dropped on the way out, and viewers see stutter while your game runs perfectly.

| Picture | About |
| --- | --- |
| 720p at 30 frames per second | 3 Mbps |
| 1080p at 60 frames per second | 6 Mbps |

Fast action needs more than slow games at the same size.

## Sound first

Viewers put up with a soft picture. They leave a stream they can't hear. Every mic has a meter. Keep voices in the yellow. Red means the sound is at the edge of **clipping**: too loud, so voices crackle and distort.

## Packets and protocols

Data travels in small chunks called **packets**. On a shaky connection, some get lost. A **protocol** is the set of rules for sending the stream.

**RTMP** is the way most platforms have taken streams for years. **SRT** is newer and recovers better when packets are lost, but only some platforms accept it, so check before the event.

A **buffer** is a little stored video that smooths out bumps. A bigger buffer is steadier but adds delay between real life and what viewers see.

## Worked example: going live at the tournament

1. A speed test at the venue shows 10 Mbps upload.
2. Three quarters of 10 is 7.5, so keep the stream under that.
3. The stream PC goes on a cable before you go live. 1080p at 60 at 6 Mbps fits.
4. Mid-event, the crowd's phones start posting videos on the same internet, and the stream's share of upload falls to 5. Frames start dropping.
5. Before going live, you turned on OBS's "Dynamically change bitrate" (Settings, Advanced, Network), so OBS lowers the bitrate on its own, to about 3.5, without stopping. Changing it by hand, or a smaller picture, means a quick stop and restart.

## Try it

1. Run a speed test and write down your **upload**, not just the download.
2. Work out three quarters of that number. That's your bitrate ceiling.
3. In OBS, open Settings, then Output, and find where the bitrate goes.

No device handy? Work out the ceiling for uploads of 4, 10 and 20 Mbps.

## Remember this

- A stream goes from sources, to a scene, to the encoder, up your upload, to the platform and out to viewers.
- Bitrate has to fit inside your upload with room to spare, about three quarters at most.
- Too much bitrate means dropped frames and stutter for viewers, even when the game looks fine.
- Clear sound matters most: keep the mic meter out of the red.
- Packets get lost on shaky lines, SRT recovers better than RTMP where it's accepted, and a bigger buffer trades delay for steadiness.`,
  key_points: [
    "A live stream goes from sources (game, camera, mic) to a scene in the streaming software, to the encoder, up the upload connection to the platform's ingest server, and out to viewers.",
    "Bitrate is how much data the stream sends per second, and it must fit inside the upload speed with room to spare, about three quarters of the measured upload at most.",
    "When the bitrate is higher than the upload can carry, frames drop and the stream stutters for viewers even though the game runs fine on the rig.",
    "Higher resolution, higher frame rate and fast action need more bitrate (about 3 Mbps for 720p at 30, about 6 for 1080p at 60), and the stream PC goes on a cable before going live.",
    "Clear sound matters more than a sharp picture, and a mic meter in the red means the sound is at the edge of clipping and will distort.",
    "Data travels in packets; RTMP is the long-standing way platforms take streams in, SRT recovers better from lost packets where the platform accepts it, and a bigger buffer trades more delay for a steadier stream.",
  ],
  glossary: [
    { term: "Encoder", meaning: "The part of the streaming software that squeezes video into a stream." },
    { term: "Bitrate", meaning: "How much data a stream sends each second, in Mbps or kbps." },
    { term: "Upload", meaning: "How fast your connection can send data out." },
    { term: "Dropped frames", meaning: "Frames the encoder couldn't send in time, so viewers see stutter." },
    { term: "Ingest server", meaning: "The platform's computer that takes in your stream." },
    { term: "Protocol", meaning: "The rules two computers follow to send something, like RTMP or SRT." },
    { term: "Buffer", meaning: "A little stored video that smooths out bumps, at the cost of delay." },
  ],
  questions: [
    {
      key: "q1",
      prompt: "The streamer's game runs smoothly, but viewers see stutter and the streaming software shows dropped frames. What's the most likely cause?",
      options: [
        "The GPU is too slow for the game",
        "The bitrate is too high for the upload",
        "The download speed is too low",
        "The mic volume is turned up too loud",
      ],
      correct_index: 1,
      explanation: "The game is fine, so the rig is fine. Dropped frames while streaming mean the stream sends more data than the upload can carry. Download doesn't carry your stream out.",
    },
    {
      key: "q2",
      prompt: "A speed test shows 8 Mbps upload. Which bitrate leaves enough room to spare?",
      options: [
        "10 Mbps",
        "8 Mbps",
        "20 Mbps",
        "6 Mbps",
      ],
      correct_index: 3,
      explanation: "Three quarters of 8 is 6, so 6 Mbps fits with room to spare. Using all 8 leaves nothing for bumps, and 10 or 20 can't fit at all.",
    },
    {
      key: "q3",
      prompt: "Mid-tournament, the venue's upload drops and the stream starts dropping frames. What's a good live fix?",
      options: [
        "Let the bitrate drop live",
        "Raise the resolution to 4K",
        "Close the game on the rig",
        "Turn the stream's audio off",
      ],
      correct_index: 0,
      explanation: "A lower bitrate fits the smaller upload, and OBS's dynamic bitrate can drop it without stopping. Raising the resolution needs even more bitrate, and closing the game ends the match.",
    },
    {
      key: "q4",
      prompt: "The stream PC is on a shaky connection that keeps losing packets. Which protocol is built to recover better?",
      options: [
        "RTMP",
        "Bluetooth",
        "SRT",
        "HDMI",
      ],
      correct_index: 2,
      explanation: "SRT was designed to recover lost packets on unreliable connections. RTMP is the long-standing standard but handles loss less well. Bluetooth and HDMI aren't streaming protocols.",
    },
    {
      key: "q5",
      prompt: "You add a bigger buffer to the stream. What's the trade-off?",
      options: [
        "Sharper, but no sound",
        "Steadier, but more delay",
        "Less delay, more stutter",
        "Faster upload, hotter GPU",
      ],
      correct_index: 1,
      explanation: "A buffer stores a little video to smooth out bumps, so the stream is steadier, but viewers see things a bit later.",
    },
  ],
};

export const ESPORTS_LESSONS: SeedLesson[] = [INSIDE_A_GAMING_RIG, BUILD_A_PC, INSTALLING_SOFTWARE, IP_ADDRESSES_AND_SUBNETS, HOW_LIVE_STREAMING_WORKS];
