// New shared library lessons for the signature courses. Audience-neutral like
// the rest of the library: the course around a lesson speaks to its audience.
//
// Every lesson follows one shape: a hook with no heading, three to five
// teaching sections (one is a worked example), "Try it", "Remember this".
// est_minutes = body words / 150, plus 4 for the try-it and the quiz.

import type { SeedLesson } from "./lessons";

const FENCE = "```";

export const SATELLITES: SeedLesson = {
  key: "satellites-space-internet",
  title: "Satellites and Space Internet",
  topic: "networking",
  summary: "How a dish on the roof reaches the internet through space, and why the height of a satellite changes how fast it feels.",
  est_minutes: 8,
  body: `A cabin in the mountains. A fishing boat far from shore. A town where a storm just tore down the lines. None of them has an internet cable, yet someone there is on a video call.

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

Signals travel at the speed of light, about 300,000 km every second. The wait for a reply is called **latency**. It is measured in **milliseconds** (ms), thousandths of a second.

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

No device handy? Step outside and look up. Count the things that would block a dish's view of the sky from your roof or yard.

## Remember this

- Satellite internet sends your data from a dish to a satellite, then down to a ground station plugged into the internet.
- Low orbit satellites fly about 550 km up and move fast, so a network needs thousands of them.
- High orbit satellites sit about 35,786 km up, stay over one spot, and still carry TV and weather.
- Delay is called latency: about 25 to 50 ms on low orbit, over half a second on high orbit.
- A dish needs a clear view of the sky.`,
  glossary: [
    { term: "Satellite", meaning: "A machine that circles Earth and can pass radio signals from one place on the ground to another." },
    { term: "Orbit", meaning: "The path a satellite follows around Earth." },
    { term: "Low orbit", meaning: "An orbit a few hundred kilometers up, where a satellite circles Earth in about an hour and a half." },
    { term: "High orbit (geostationary)", meaning: "An orbit about 35,786 km above the equator, where a satellite circles once a day and so stays over one spot." },
    { term: "Ground station", meaning: "A large dish on the ground that connects a satellite network to the rest of the internet." },
    { term: "Latency", meaning: "The delay between sending a request and getting the reply." },
    { term: "Millisecond (ms)", meaning: "One thousandth of a second, the unit used to measure latency." },
  ],
  key_points: [
    "Satellite internet sends data by radio from a dish at your home up to a satellite and down to a ground station, instead of through a cable in the ground.",
    "A ground station is a large dish on the ground that connects the satellite network to the rest of the internet.",
    "Low orbit satellites fly about 550 km up and circle Earth in about 95 minutes, so a network needs thousands of them and the dish hands the connection from one to the next.",
    "High orbit (geostationary) satellites sit about 35,786 km up and circle once a day, so they stay over one spot; it is a different orbit that is still used for TV, weather, and wide coverage.",
    "Latency is the delay before a reply arrives, measured in milliseconds: usually about 25 to 50 ms on low orbit, and over half a second (about 600 ms) on high orbit because the signal travels about 143,000 km there and back.",
    "A delay of half a second is easy to notice on calls and in fast games but barely matters for watching a movie.",
    "A dish needs a clear view of the sky; trees, buildings, and heavy rain or snow can weaken the signal.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "On a friend's satellite internet, every video call has a pause of more than half a second before the other person hears them. The dish has a clear view of the sky. What is the most likely cause?",
      options: [
        "The dish keeps handing off between fast-moving low orbit satellites",
        "The ground station is passing the call along one piece at a time",
        "Radio signals slow down a great deal once they leave the air",
        "The service uses a high orbit satellite, so the signal travels much farther",
      ],
      correct_index: 3,
      explanation: "A round trip through a high orbit satellite covers about 143,000 km, which takes about half a second before ground equipment adds more. Hand-offs on low orbit happen in the background, and low orbit delay is usually only 25 to 50 ms.",
    },
    {
      key: "q2",
      prompt: "A family's satellite internet worked all winter and turned spotty in late spring. Their plan and equipment did not change. The dish sits beside tall trees. What is most likely happening?",
      options: [
        "New leaves now block part of the dish's view of the sky",
        "Warm weather slows the signal on its way up to space",
        "The satellite has drifted into a higher, slower orbit",
        "The ground station has moved farther from the house",
      ],
      correct_index: 0,
      explanation: "A dish needs a clear view of the sky, and leaves that grow in can weaken the signal the same way buildings or heavy rain can. Warm weather is not the cause, because radio signals cross the air at close to the speed of light in any season.",
    },
    {
      key: "q3",
      prompt: "A dish and its satellite are both working, but the ground station that satellite uses has lost its link to the internet. What happens when you request a web page?",
      options: [
        "The page loads as usual, because the satellite keeps a copy of the web",
        "The page loads slowly, because the dish sends it straight to the website",
        "The request reaches the satellite but has no way onto the internet",
        "The request never leaves the dish until the station is repaired",
      ],
      correct_index: 2,
      explanation: "The ground station is the stop that plugs the satellite network into the rest of the internet, so without it the request has nowhere to go. A satellite only passes data along and does not keep copies of websites.",
    },
    {
      key: "q4",
      prompt: "A low orbit satellite passes out of view of a dish every few minutes, yet a long video call on that dish never drops. What makes that possible?",
      options: [
        "The satellite slows down to stay above the dish during the call",
        "The dish hands the connection to the next satellite coming into view",
        "The call is saved up and sent in bursts when a satellite returns",
        "The dish switches to a ground cable while it waits for a satellite",
      ],
      correct_index: 1,
      explanation: "A low orbit network has thousands of satellites so one is always in view, and the dish hands the connection from one to the next. No satellite waits over the dish, because each one circles Earth in about 95 minutes.",
    },
    {
      key: "q5",
      prompt: "A weather service wants one satellite to watch the same part of the planet all day, using ground dishes that never have to move. Which orbit fits?",
      options: [
        "High orbit, where a satellite circles once a day and stays over one spot",
        "Low orbit, where a satellite is close enough to pick out fine detail",
        "Low orbit, where thousands of satellites take turns over each area",
        "Either orbit, since every satellite stays above the place it launched from",
      ],
      correct_index: 0,
      explanation: "At about 35,786 km a satellite takes one day to circle, the same as Earth's spin, so it stays over one spot and sees a huge area. A single low orbit satellite is overhead for only a few minutes, so it cannot watch one region all day.",
    },
  ],
};

export const INTERNET_SPEED: SeedLesson = {
  key: "internet-speed",
  title: "Internet Speed: Download, Upload and Lag",
  topic: "networking",
  summary: "The three numbers behind an internet connection, how to turn a plan's speed into a download time, and why a fast connection can still lag.",
  est_minutes: 8,
  body: `The plan says 500 Mbps, and a speed test agrees. But your video call still freezes whenever someone starts a download, and posting one video takes ten minutes.

The plan is not lying. It is showing you one number out of three. What are the other two, and which one is causing the trouble?

## Three numbers, not one

| Number | What it measures | You notice it when |
| --- | --- | --- |
| **Download** | How fast data comes to you, in Mbps | A show buffers, or a game takes hours to install |
| **Upload** | How fast data leaves you, in Mbps | Posting a video is slow, or you look blurry on a call |
| **Latency**, also called **ping** | How long a small message takes to go out and come back, in ms | A game or a call reacts late |

**Mbps** means megabits per second. A **millisecond** (ms) is a thousandth of a second. For download and upload, higher is better. For latency, lower is better. Under about 50 ms feels instant. Over about 150 ms, you notice.

Many home plans give far more download than upload, because most people take in more than they send. A plan might be 500 down and 20 up.

## Worked example: how long will this download take

Plans are sold in megabits. Files are measured in megabytes (MB) and gigabytes (GB). One **byte** is eight **bits**, so the first step is always to divide by eight.

Say your plan is 200 Mbps and a game is 50 GB.

1. Divide the plan speed by eight: 200 ÷ 8 = 25 megabytes each second.
2. Turn the game into megabytes: 50 GB is about 50,000 MB.
3. Divide the size by the speed: 50,000 ÷ 25 = 2,000 seconds.
4. That is about 33 minutes.

Real downloads run a little slower than the plan's number, so allow some extra time.

## Why a fast plan can still lag

Everything in a home shares one connection. A live stream or a video call needs a steady amount every second. A 1080p live stream sends about 6 Mbps, so it needs about 8 Mbps of upload to stay steady. A big download or upload is different. It takes all it can get until it finishes.

When a big transfer fills the line, every other message waits behind it. Your speed looks fine, but your latency jumps. That wait is **lag**.

A faster plan often does not fix lag, because the big transfer fills that too. Pausing the transfer, or running it overnight, does.

## Try it

1. Connect to Wi-Fi and open a free speed test, such as [speedtest.net](https://www.speedtest.net). Start the test.
2. Write down three numbers: download, upload, and ping.
3. Divide your download number by eight. That is about how many megabytes you can pull down each second.
4. Start a video on another device and run the test again. See which number changed most.

No device handy? Find an internet bill or an ad for a plan. Look for the speed, and check whether it lists upload at all.

## Remember this

- Download is data coming to you, and upload is data leaving you.
- Plans are sold in megabits per second, so divide by eight to get megabytes per second.
- Many plans have far less upload than download, which matters for posting, streaming, and video calls.
- Latency, or ping, is delay measured in milliseconds, and it is not the same thing as speed.
- A big transfer that fills the line makes everything else wait, and pausing it fixes lag when a bigger plan may not.`,
  glossary: [
    { term: "Download", meaning: "Data coming to your device, such as a show playing or a game installing." },
    { term: "Upload", meaning: "Data leaving your device, such as a video you post or your camera on a call." },
    { term: "Mbps", meaning: "Megabits per second, the unit internet plans use for speed." },
    { term: "Bit and byte", meaning: "A bit is the smallest piece of data, and a byte is eight bits; plans count bits and files count bytes." },
    { term: "Latency (ping)", meaning: "How long a small message takes to go out and come back, measured in milliseconds." },
    { term: "Millisecond (ms)", meaning: "One thousandth of a second." },
    { term: "Lag", meaning: "A delay you can feel, caused by high latency." },
  ],
  key_points: [
    "Download is how fast data comes to you, and upload is how fast data leaves you; both are measured in megabits per second (Mbps), and higher is better.",
    "Latency, also called ping, is how long a small message takes to go out and come back, measured in milliseconds; lower is better, and over about 150 ms you notice the delay.",
    "Many home plans give far more download than upload, which matters when you post videos, live stream, or make video calls.",
    "One byte is eight bits, so you divide a plan's Mbps by eight to get megabytes per second: a 200 Mbps plan moves about 25 megabytes a second and downloads a 50 GB game in about 33 minutes.",
    "Everything in a home shares one connection; live streams and calls need a steady amount every second, while big downloads and uploads take all they can get.",
    "A big transfer that fills the line makes other messages wait, which raises latency and causes lag; pausing the transfer fixes it, and a faster plan often does not.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "You are live streaming in 1080p on a plan with 500 Mbps download and 10 Mbps upload. The stream is smooth until you start posting a large video. What is happening?",
      options: [
        "The post is using up the download that the stream depends on",
        "The post and the stream are splitting the plan's small upload",
        "The stream's ping is rising because the plan is too fast for it",
        "The router pauses a stream whenever a file is being sent",
      ],
      correct_index: 1,
      explanation: "Streaming and posting both send data out, so they share the 10 Mbps of upload and the stream stops getting the steady 6 Mbps it needs. Download is not the problem, because neither job is pulling much data in.",
    },
    {
      key: "q2",
      prompt: "Your plan is 400 Mbps and you want a 30 GB game. About how long should the download take?",
      options: ["About 1 minute", "About 10 minutes", "About 40 minutes", "About 80 minutes"],
      correct_index: 1,
      explanation: "400 Mbps divided by eight is 50 megabytes a second, and 30,000 megabytes divided by 50 is 600 seconds, which is 10 minutes. About 1 minute is the answer you get if you forget that a byte is eight bits.",
    },
    {
      key: "q3",
      prompt: "Your online match lags every time someone at home starts a big download. A speed test still shows the plan's full speed. What should you try first?",
      options: [
        "Upgrade to a plan with a higher download speed",
        "Move the game console closer to the router",
        "Switch the match to a lower picture quality",
        "Pause the download, or set it to run overnight",
      ],
      correct_index: 3,
      explanation: "The download fills the line, so the match's small messages wait behind it and latency jumps. A faster plan is tempting, but the download fills that too, so the waiting stays.",
    },
    {
      key: "q4",
      prompt: "Two plans cost the same. Plan A is 300 Mbps down and 300 up. Plan B is 900 down and 20 up. You upload long videos every day and watch a little TV. Which fits you better?",
      options: [
        "Plan A, because your biggest job is sending data out",
        "Plan B, because 900 is the largest number on offer",
        "Plan B, because uploads use the download speed too",
        "Either one, because both plans have the same latency",
      ],
      correct_index: 0,
      explanation: "Uploading video uses upload speed, and Plan A has fifteen times more of it. Plan B's 900 looks better, but that number only helps data coming to you.",
    },
    {
      key: "q5",
      prompt: "A speed test shows download 250 Mbps, upload 15 Mbps, and ping 300 ms. On video calls your picture is sharp, but people say you answer late. Which number explains it?",
      options: [
        "The download, because 250 Mbps is too low for calls",
        "The upload, because 15 Mbps is too low for calls",
        "The ping, because 300 ms is a delay you can notice",
        "None of them, because all three numbers are normal",
      ],
      correct_index: 2,
      explanation: "Ping is the delay on every message, and 300 ms is well past the point where people notice it in conversation. The upload is not the cause, because a sharp picture shows the call is getting the speed it needs.",
    },
  ],
};

export const DATA_CENTERS: SeedLesson = {
  key: "data-centers",
  title: "Data Centers: Where the Cloud Lives",
  topic: "cloud",
  summary: "What is inside the buildings that run the cloud, and how they keep your files safe through heat, power cuts and disasters.",
  est_minutes: 8,
  body: `You drop your phone in a lake. A week later you sign in on a new one, and every photo is there. They were never only on your phone.

People say the photos were "in the cloud." But a photo has to sit on a real machine somewhere. Where is that machine, and what keeps it running when the power goes out?

## The cloud is a building full of computers

A **data center** is a building made to hold **servers**. A server is a computer whose job is to store things or do work for other computers. It has no screen or keyboard. People reach it over the network.

Servers slide into tall metal frames called **racks**, which stand in long rows. "The cloud" means someone else's servers, in a building like this, doing work for you.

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

No device handy? Picture a hospital in a blackout. List what must stay on, and what would do the job of the UPS and generators.

## Remember this

- The cloud is someone else's servers, in a building called a data center.
- Servers make heat, so cool air goes in the front of the racks and hot air comes out the back.
- When power fails, UPS batteries carry the load at once and generators take over soon after.
- Redundancy means keeping a spare for anything that could fail.
- Cloud companies keep a backup copy of your data in a different building, often a different region.`,
  glossary: [
    { term: "Data center", meaning: "A building made to hold servers and keep them cool, powered, connected, and secure." },
    { term: "Server", meaning: "A computer whose job is to store things or do work for other computers over a network." },
    { term: "Rack", meaning: "A tall metal frame that holds a stack of servers." },
    { term: "Cold aisle and hot aisle", meaning: "The cool-air side in front of a row of racks and the hot-air side behind it." },
    { term: "UPS", meaning: "An uninterruptible power supply: batteries that are always connected and take over the instant power drops." },
    { term: "Generator", meaning: "A large engine that makes electricity for the building when the power company's line is down." },
    { term: "Redundancy", meaning: "Keeping a spare for anything that could fail." },
    { term: "Backup copy", meaning: "A second copy of data kept somewhere else in case the first is lost." },
  ],
  key_points: [
    "A data center is a building full of servers, and the cloud means someone else's servers in a building like that, reached over the network.",
    "Servers are computers with no screen or keyboard that slide into tall frames called racks, set in long rows.",
    "Servers turn nearly all their power into heat, so cool air is fed to the front of the racks (the cold aisle) and hot air is pulled away from the back (the hot aisle).",
    "When utility power fails, UPS batteries that are always connected carry the load at once, and backup generators start on their own and take over within about a minute.",
    "Redundancy means keeping a spare for anything that could fail, including lines from several internet providers so a cut line does not make the servers unreachable.",
    "Cloud companies keep backup copies of data in a second data center, in a different building and often a different region, so one fire or flood cannot destroy both.",
    "Data centers run day and night and are kept working by technicians who install and repair servers and by crews who look after power, cooling, and security.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "A storm cuts the power line to a data center. The generators need about thirty seconds to start, yet no server shuts off. What carried the load in between?",
      options: [
        "Spare power supplies built into each server",
        "A backup copy held in a second data center",
        "UPS batteries that are always connected",
        "The generators, which had been running all along",
      ],
      correct_index: 2,
      explanation: "UPS batteries are always connected, so they take the load the instant utility power drops and hold it until the generators are ready. A spare power supply inside a server does not help here, because it still needs electricity coming into the building.",
    },
    {
      key: "q2",
      prompt: "Someone stacks boxes in the cold aisle, right against the front of a rack. Within an hour those servers slow down. Why?",
      options: [
        "They can't pull in cool air at the front, so they overheat",
        "They can't push hot air out the back, so it builds up inside",
        "The boxes block the network signal the servers depend on",
        "The boxes draw power away from the rack they are touching",
      ],
      correct_index: 0,
      explanation: "Servers take in cool air from the cold aisle at the front, and a server that gets too hot slows itself down. Hot air leaves from the back into the hot aisle, which the boxes are not blocking.",
    },
    {
      key: "q3",
      prompt: "A flood ruins every server in one data center. A week later its customers still have all their files. What most likely saved them?",
      options: [
        "Backup generators that kept running through the flood",
        "A second copy kept on another rack in the same building",
        "Spare power supplies built into each of the servers",
        "Backup copies kept in a data center in a different region",
      ],
      correct_index: 3,
      explanation: "Cloud companies keep backup copies in a second data center, often in a different region, so one disaster cannot reach both. A copy on another rack in the same building would have been lost in the same flood.",
    },
    {
      key: "q4",
      prompt: "A company wants its website to stay reachable even if a digging crew cuts an internet line outside the data center. What should it look for?",
      options: [
        "A data center with larger UPS batteries and extra fuel",
        "A data center with lines from several internet providers",
        "A data center with colder air in each of its cold aisles",
        "A data center with taller racks and room for more servers",
      ],
      correct_index: 1,
      explanation: "When several providers run lines into the building, traffic can take another line if one is cut. Bigger batteries keep servers powered, but a powered server is no use if nothing can reach it.",
    },
    {
      key: "q5",
      prompt: "Your phone breaks. You sign in on a new one and your photos appear. Where were those photos kept the whole time?",
      options: [
        "On servers in a company's data center, reached over the internet",
        "On the phone company's cell towers closest to your home",
        "On the SIM card that moved from the old phone to the new one",
        "On other people's phones that use the same photo app",
      ],
      correct_index: 0,
      explanation: "Saving to the cloud means your files sit on a company's servers in a data center, and your phone fetches them over the network. Cell towers only pass data along and do not store your photos.",
    },
  ],
};

export const ROBOTS: SeedLesson = {
  key: "robots-sense-move",
  title: "How Robots Sense and Move",
  topic: "emerging",
  summary: "The three parts every robot needs, the loop that runs them many times a second, and why people stay in charge.",
  est_minutes: 8,
  body: `A robot vacuum rolls toward the top of the stairs. It reaches the edge, stops, turns, and keeps cleaning. Nobody is steering it.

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

## Worked example: following a line of tape

A small robot has two line sensors underneath, one left and one right. Each shines light at the floor and measures what bounces back. Dark tape reflects less than a light floor.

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

No device handy? Walk up to an automatic door. Name its sensor, the decision its controller makes, and its actuator.

## Remember this

- A robot needs sensors to notice, a controller to decide, and actuators to act.
- A robot repeats a sense, think, act loop many times a second and makes a small correction each time.
- Simple rules are predictable, and machine learning handles messy jobs like recognizing objects.
- People stay in charge, because a bad reading or an unplanned situation can fool a robot.`,
  glossary: [
    { term: "Robot", meaning: "A machine that notices what is around it, decides what to do, and does it on its own." },
    { term: "Sensor", meaning: "A part that measures something in the real world and turns it into a number." },
    { term: "Controller", meaning: "The robot's computer, which runs a program that reads the sensors and decides what to do." },
    { term: "Microcontroller", meaning: "A small computer built on a single chip, often used as a robot's controller." },
    { term: "Actuator", meaning: "A part that makes something happen in the real world, such as a motor." },
    { term: "Servo motor", meaning: "A motor that turns to an exact position and holds it." },
    { term: "Machine learning", meaning: "Training a program on many examples until it can recognize things without a written rule for each one." },
    { term: "Emergency stop", meaning: "A button that halts a robot's movement right away." },
  ],
  key_points: [
    "A robot is a machine that notices what is around it, decides what to do, and acts on its own, using sensors, a controller, and actuators.",
    "A sensor measures something in the real world, such as a bump, a distance, light bouncing off the floor, or a camera picture, and turns it into a number the program can use.",
    "The controller is a small computer, often a microcontroller on one chip, that runs a program which reads the sensors and decides what the actuators do.",
    "Actuators make things happen in the real world; most are motors, and a servo motor turns to an exact position and holds it.",
    "A robot repeats a sense, think, act loop many times every second, so each correction is tiny and the movement looks smooth.",
    "Simple written rules are predictable and easy to test, machine learning handles messy jobs like recognizing objects, and most robots keep simple rules for anything that must never go wrong.",
    "A robot only knows what its sensors tell it and can be fooled by a dirty sensor or an unplanned situation, so people set the goals, check the work, and keep an emergency stop within reach.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "A robot vacuum stops right at the top of the stairs, turns, and keeps cleaning. Which sensor most likely prevented a fall?",
      options: [
        "A bump switch that clicks when the robot touches something",
        "A sensor aimed at the floor that notices when the floor drops away",
        "A light sensor that measures how bright the room is",
        "A wheel sensor that counts how far each wheel has turned",
      ],
      correct_index: 1,
      explanation: "A sensor aimed down measures the floor falling away before the wheels reach the edge. A bump switch only clicks after the robot hits something, and there is nothing to hit at the top of a staircase.",
    },
    {
      key: "q2",
      prompt: "A line-following robot's program is changed so it reads its sensors only once every two seconds. What will you most likely see?",
      options: [
        "It follows the tape more smoothly, with fewer corrections",
        "It follows the tape the same way, only using less battery",
        "It drifts far off the tape before each correction, or loses it",
        "It stops moving, because motors need constant sensor readings",
      ],
      correct_index: 2,
      explanation: "The loop works because it repeats many times a second, so each drift is caught while it is still tiny. Fewer corrections do not make a smoother path, because each one comes late and has to be large.",
    },
    {
      key: "q3",
      prompt: "A warehouse robot has worked well for months. This week it keeps bumping into shelves. Nobody changed its program. What should you check first?",
      options: [
        "Whether a sensor is dirty, blocked, or knocked out of place",
        "Whether the program needs a new rule for each of the shelves",
        "Whether the motors have become too strong for the floor",
        "Whether the robot needs more examples to learn from",
      ],
      correct_index: 0,
      explanation: "A robot only knows what its sensors tell it, so a dirty or blocked sensor makes a good program act on bad readings. The rules are not the first suspect, because the same program worked for months.",
    },
    {
      key: "q4",
      prompt: "A robot arm must swing one joint to exactly 90 degrees and hold it there while a part is glued. Which actuator fits that joint?",
      options: [
        "A plain motor that is run at low power",
        "A plain motor that is run at full power",
        "A gripper that squeezes the joint in place",
        "A servo motor that is set to that position",
      ],
      correct_index: 3,
      explanation: "A servo motor turns to an exact position and holds it, which is what the joint needs. A plain motor spins for as long as it has power, so low power only makes it spin more slowly.",
    },
    {
      key: "q5",
      prompt: "A sorting robot must tell ripe fruit from unripe fruit in camera pictures. It must also stop at once if a hand enters its work area. Which design makes the most sense?",
      options: [
        "Simple written rules for both of the jobs",
        "Machine learning for both of the jobs",
        "Machine learning for the fruit, a simple rule for the stop",
        "A simple rule for the fruit, machine learning for the stop",
      ],
      correct_index: 2,
      explanation: "Fruit varies too much for written rules, so the robot learns it from examples, while the stop has to be predictable and easy to test. Machine learning for both is the tempting choice, but anything that must never go wrong is safer as a simple rule.",
    },
  ],
};

export const PRINTING_3D: SeedLesson = {
  key: "3d-printing",
  title: "3D Printing: From File to Object",
  topic: "emerging",
  summary: "How a file on a computer becomes a solid object, one thin layer at a time, and the choices that make a print work.",
  est_minutes: 8,
  body: `The battery cover on a remote snaps. The company stopped selling that part years ago. A neighbor says, "Measure it for me. I'll print you one tonight."

By morning there is a new cover, and it fits. How does a file on a computer turn into a solid object you can hold?

## From file to object in three stages

Most ways of making things cut material away from a block. A **3D printer** adds material in thin layers, only where the object needs it.

1. **A 3D model.** This is a file that describes a shape. You design one in **CAD** (computer-aided design) software, or download one that someone shared.
2. **A slicer.** This program cuts the model into hundreds of thin, flat layers and plans the printer's path for each one.
3. **The printer.** The common home type is called **FDM**. It pushes **filament**, a thin string of plastic, through a hot **nozzle**. The nozzle melts the plastic and draws each layer on a flat **build plate**. Each layer cools and sticks to the one below.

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

Plastic prints are weakest between layers. Do not trust one where a break could hurt someone.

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
  glossary: [
    { term: "3D model", meaning: "A computer file that describes the shape of an object." },
    { term: "CAD", meaning: "Computer-aided design: software for drawing a 3D model." },
    { term: "Slicer", meaning: "A program that cuts a 3D model into thin layers and plans the path the printer follows for each one." },
    { term: "FDM", meaning: "The common kind of 3D printing, which melts plastic and lays it down layer by layer." },
    { term: "Filament", meaning: "The thin string of plastic, wound on a spool, that an FDM printer melts." },
    { term: "Layer height", meaning: "How thick each printed layer is, usually a fraction of a millimeter." },
    { term: "Infill", meaning: "The pattern that fills the inside of a print, set as a percentage." },
    { term: "Overhang and supports", meaning: "An overhang is a part that sticks out with nothing under it, and supports are temporary scaffolding printed to hold it up." },
  ],
  key_points: [
    "A 3D printer builds an object by adding material in thin layers, one on top of the next, only where the object needs it.",
    "A print starts as a 3D model, a file that describes a shape, which you design in CAD software or download, and a slicer program then cuts it into hundreds of thin layers and plans the printer's path for each one.",
    "An FDM printer pushes plastic filament through a hot nozzle that melts it and draws each layer on a build plate, where it cools and sticks to the layer below.",
    "Layer height is how thick each layer is: thinner layers look smoother but take longer, so halving the layer height about doubles the print time.",
    "Infill is the pattern that fills the inside of a print, and more infill makes a part stronger but uses more plastic and time.",
    "A printer cannot print on air, so a part that leans out more than about 45 degrees from straight up needs supports or a model turned to a better angle.",
    "Plastic prints are weakest between layers and should not be trusted where a break could hurt someone, and the nozzle, at around 200 degrees Celsius, and the build plate are hot enough to burn.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "A printed shelf bracket bends under a light load. It was sliced at 10 percent infill. Which change helps most?",
      options: [
        "Use thinner layers so the surface comes out smoother",
        "Add supports under the bracket while it is printing",
        "Lower the nozzle temperature so the plastic sets faster",
        "Raise the infill so there is more plastic inside it",
      ],
      correct_index: 3,
      explanation: "Infill is the pattern inside the part, and more of it makes the part stronger at the cost of plastic and time. Thinner layers mainly change how smooth the surface looks, not how much plastic is holding the part together.",
    },
    {
      key: "q2",
      prompt: "A part has a flat arm that sticks straight out sideways. The arm droops every time it prints. What is the fix?",
      options: [
        "Add supports under the arm, or turn the model so the arm lies flat",
        "Raise the infill so the arm is solid plastic all the way through",
        "Use thicker layers so the arm is finished before it can droop",
        "Slice the same model again and print it a second time",
      ],
      correct_index: 0,
      explanation: "A printer cannot print on air, so the arm needs supports beneath it or an angle where it rests on something. More infill only changes the inside of the arm and still leaves its first layer with nothing under it.",
    },
    {
      key: "q3",
      prompt: "You download a 3D model and copy it straight to the printer. The printer cannot run the file. Which step was skipped?",
      options: [
        "Drawing the model again in CAD software",
        "Running it through a slicer to make layers and paths",
        "Heating the build plate before loading the file",
        "Changing the filament to suit the model's shape",
      ],
      correct_index: 1,
      explanation: "A model only describes a shape, and the slicer is what turns it into layer-by-layer paths the printer can follow. Drawing it again in CAD would give you another shape file, which the printer still could not run.",
    },
    {
      key: "q4",
      prompt: "A part 40 mm tall, sliced at 0.2 mm layers, takes two hours to print. You slice it again at 0.1 mm. What should you expect?",
      options: [
        "About 200 layers, about one hour, and a rougher surface",
        "About 200 layers, about two hours, and a stronger part",
        "About 400 layers, about four hours, and a smoother surface",
        "About 400 layers, about one hour, and a smoother surface",
      ],
      correct_index: 2,
      explanation: "Halving the layer height doubles the layers from 200 to 400, so the print takes about twice as long and looks smoother. Thinner layers do not print faster, because the nozzle has to cover the same shape twice as many times.",
    },
    {
      key: "q5",
      prompt: "A friend wants to print a replacement buckle for a child's car seat. What is the best advice?",
      options: [
        "Print it at high infill, and it will be as strong as the original",
        "Don't print it, because a break there could hurt someone",
        "Print it with thin layers, so the layers bond more tightly",
        "Print it with supports, so the buckle keeps its exact shape",
      ],
      correct_index: 1,
      explanation: "Plastic prints are weakest between layers, so they should not be trusted where a break could hurt someone. High infill adds strength, but it does not remove the weak lines between layers.",
    },
  ],
};

export const HOW_SOFTWARE_IS_MADE: SeedLesson = {
  key: "how-software-is-made",
  title: "How Software Gets Made",
  topic: "software",
  summary: "What a program is, the four building blocks of code, why bugs happen, and how software goes from an idea to an app that keeps getting updated.",
  est_minutes: 8,
  body: `You tap "Order" in a pizza app. It charges your card, tells the shop, and starts a tracker. Nobody is watching your order.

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

A coach wants to know how many players scored over 100. First, the steps in plain words.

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

Teams plan before they code. Testing means trying to break the program before users do. After release, updates fix bugs and add features.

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
  glossary: [
    { term: "Program", meaning: "A list of exact steps for a computer to follow." },
    { term: "Code", meaning: "The steps of a program written in a programming language." },
    { term: "Programming language", meaning: "A language strict enough for a computer to run, such as Python or JavaScript." },
    { term: "Variable", meaning: "A named place that holds a value that can change." },
    { term: "If/else", meaning: "A decision in code: do one thing if something is true, and another thing if it is not." },
    { term: "Loop", meaning: "A part of a program that repeats the same steps." },
    { term: "Function", meaning: "A set of steps packaged under one name so it can be reused." },
    { term: "Bug and debugging", meaning: "A bug is a mistake that makes a program do the wrong thing, and debugging is finding and fixing it." },
  ],
  key_points: [
    "A program is a list of exact steps for a computer, and code is those steps written in a programming language that a computer can run.",
    "A computer does each step exactly as written, in order, and does not guess what you meant.",
    "Most code is built from four blocks: a variable holds a value that can change, an if/else makes a decision, a loop repeats steps, and a function packages steps under one name to reuse.",
    "A bug is a mistake that makes a program do the wrong thing, usually because the computer did what it was told and not what was meant; debugging is running the program, comparing the result with what you expected, and tracing the steps to find and fix the mistake.",
    "Software goes from idea to plan to code to test to release, and after release it keeps getting updates that fix bugs and add features.",
    "Different programming languages suit different jobs: Python for data and automation, JavaScript for web pages that respond to clicks, SQL for questions to a database, and Swift for iPhone apps.",
    "AI coding tools can write code from a plain request, but a person still has to say exactly what is wanted, read the code, and test it.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "A store's program should give a discount to shoppers aged 65 and older. A 65-year-old gets no discount. The code says: if age is over 65, apply the discount. What is going on?",
      options: [
        "The code does what it says, and \"over 65\" leaves out exactly 65",
        "The computer slipped up on the math for this one shopper",
        "The loop stopped running before it reached this shopper",
        "The variable holding the age cannot store a number that high",
      ],
      correct_index: 0,
      explanation: "The computer follows the step exactly as written, and \"over 65\" does not include 65, so the rule has to say \"65 or more.\" Computers do not make one-off math slips, so the bug is in the instruction and not in the machine.",
    },
    {
      key: "q2",
      prompt: "A program starts a count at 0. It looks at the scores 90, 150, 100 and 200, one at a time. If a score is over 100, it adds 1 to the count. What does it show at the end?",
      options: ["1", "2", "3", "4"],
      correct_index: 1,
      explanation: "Only 150 and 200 are over 100, so the count goes up twice and ends at 2. The answer 3 counts the score of exactly 100, which \"over 100\" leaves out.",
    },
    {
      key: "q3",
      prompt: "An app has the same twelve lines for working out sales tax copied into nine places. The tax rules change, and one copy gets missed. What would have prevented this?",
      options: [
        "Storing the twelve lines in nine separate variables",
        "Wrapping each copy in an if/else decision of its own",
        "Running all nine of the copies inside a single loop",
        "Putting the lines in one function and reusing it",
      ],
      correct_index: 3,
      explanation: "A function packages steps under one name, so a change is made once and every place that uses it gets the fix. A loop repeats steps in one spot, but it does not let nine different parts of an app share them.",
    },
    {
      key: "q4",
      prompt: "You ask an AI coding tool for a program that lists customers \"from best to worst.\" It returns code that sorts them by name. What should you do next?",
      options: [
        "Use the code as it is, since AI-written code is already tested",
        "Ask the same question again until the answer looks different",
        "Say exactly what \"best\" means, then read and test the new code",
        "Switch to another programming language and ask again",
      ],
      correct_index: 2,
      explanation: "The request was unclear, so a person has to say exactly what is wanted and then read and test what comes back. AI-written code has not been tested for your purpose until someone runs it and checks the result.",
    },
    {
      key: "q5",
      prompt: "A team finishes coding a feature on Friday and wants to release it that night without testing. What is the main risk?",
      options: [
        "Users hit the bugs, because nobody checked the results first",
        "The code runs slower, because testing is what speeds it up",
        "The feature can't be updated later, because updates need tests",
        "The plan gets lost, because testing is where it is written down",
      ],
      correct_index: 0,
      explanation: "Testing is the stage where people try to break the program and compare what it does with what was expected, so skipping it sends bugs straight to users. Testing finds mistakes and does not make code run faster.",
    },
  ],
};

export const DATA_AND_DATABASES: SeedLesson = {
  key: "data-and-databases",
  title: "Data and Databases",
  topic: "data",
  summary: "Why a table beats a list, what a database adds, how a query asks a precise question, and how data about people is kept safe.",
  est_minutes: 8,
  body: `A coach keeps the team roster in a notes app. With eight players it works. With eighty, the question "Who hasn't paid?" means reading every line.

Your bank's app answers harder questions about millions of people in under a second. What does it have that the notes app does not?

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

Most apps you use are a screen on top of a database. Check a balance or track a delivery, and the app runs a query and shows the answer.

| Compare | Spreadsheet | Database |
| --- | --- | --- |
| Best for | One person or a small team, thousands of rows | Apps and large groups, millions of rows |
| Rules for each column | Loose | Strict types |

## Looking after data about people

A roster holds children's names and ages, so it needs two protections.

A **backup** is a second copy kept somewhere else, so a broken laptop is not the end of the roster. **Permissions** control who can see or change what. A coach sees every row. A parent sees only their own child's.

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
  glossary: [
    { term: "Data", meaning: "Facts stored so a computer can use them." },
    { term: "Table", meaning: "Data laid out in rows and columns, where each row is one thing and each column is one fact about it." },
    { term: "Data type", meaning: "The kind of value a column holds, such as text, number, date, or yes/no." },
    { term: "Filter and sort", meaning: "Filtering hides the rows that don't match a rule, and sorting puts the rows in order by one column." },
    { term: "Database", meaning: "A set of tables that a program can search, sort, and update quickly and safely, for many people at once." },
    { term: "Query", meaning: "A precise question asked of a database." },
    { term: "SQL", meaning: "The most common language for writing database queries." },
    { term: "Backup and permissions", meaning: "A backup is a second copy of data kept somewhere else, and permissions are the rules for who can see or change it." },
  ],
  key_points: [
    "Data is facts stored so a computer can use them, and a loose list or note is easy for a person to read but hard for a computer to search.",
    "A table organizes data so each row is one thing and each column is one fact about every thing.",
    "Each column has a data type, such as text, number, date, or yes/no, and the right type lets a computer sort and do math correctly.",
    "Filtering hides the rows that don't match a rule and sorting puts rows in order by a column, and together they answer questions without changing the data.",
    "A database is a set of tables that a program can search, sort, and update quickly and safely, for many people at once; a spreadsheet suits one person or a small team with thousands of rows, and a database suits apps and large groups with millions.",
    "A query is a precise question to a database, usually written in SQL, and most apps are a screen on top of a database that runs queries and shows you the answers.",
    "Data about people needs a backup, which is a second copy kept somewhere else, and permissions, which control who can see or change what.",
  ],
  questions: [
    {
      key: "q1",
      prompt: "A club sorts its roster by age, youngest first. The ages come out in this order: 10, 11, 12, 9. What is the most likely cause?",
      options: [
        "The sort is set to largest first instead of smallest first",
        "A filter is hiding some of the rows in the table",
        "The age column is stored as text instead of as numbers",
        "The roster has too many rows for the app to sort",
      ],
      correct_index: 2,
      explanation: "Text is put in order one character at a time, so \"10\" lands ahead of \"9\" because 1 comes before 9. A largest-first sort would have put 12 at the top, which is not what happened.",
    },
    {
      key: "q2",
      prompt: "A store's stock table has the columns Item, Price, In stock, and Date added. A customer wants the cheapest item they can buy today. What do you do?",
      options: [
        "Sort by Price, smallest first, and take the top row",
        "Filter In stock to yes, then sort by Price, smallest first",
        "Filter Price to the lowest number, then sort by Item",
        "Sort by Date added, newest first, and take the top row",
      ],
      correct_index: 1,
      explanation: "Filtering to in-stock rows removes what can't be bought, and sorting by price then puts the cheapest of the rest on top. Sorting by price alone can leave a sold-out item in the top row.",
    },
    {
      key: "q3",
      prompt: "A clinic keeps appointments in one shared spreadsheet. Forty staff edit it all day. Entries keep getting overwritten or typed in the wrong format. What would fit better?",
      options: [
        "A database, which is built for many users and strict columns",
        "A separate copy of the spreadsheet for each staff member",
        "A notes app, which has fewer rules about what goes where",
        "A bigger spreadsheet, with more rows and more columns",
      ],
      correct_index: 0,
      explanation: "A database lets many people update data at once and holds each column to a strict type. Separate copies sound tidy, but forty copies would soon disagree about who is booked when.",
    },
    {
      key: "q4",
      prompt: "A youth program's only copy of its sign-up list is on a laptop that anyone can open. The laptop is stolen. Which two protections were missing?",
      options: [
        "A sort order, and a filter on the Paid column",
        "A second table, and a longer name for the file",
        "A query language, and a date column for each row",
        "A backup kept elsewhere, and limits on who can open it",
      ],
      correct_index: 3,
      explanation: "A backup kept somewhere else would have saved the list, and permissions would have kept a stranger from reading children's details. Sorting and filtering only change how a list is viewed and protect nothing.",
    },
    {
      key: "q5",
      prompt: "You open a food delivery app and tap \"Past orders.\" What is most likely happening behind the screen?",
      options: [
        "The app reads a list that was saved inside it when you installed it",
        "The app sends a query to a database and shows the rows for your account",
        "The app asks each restaurant to look through its own paper records",
        "The app searches the whole internet for mentions of your name",
      ],
      correct_index: 1,
      explanation: "Most apps are a screen on top of a database, so the app asks a precise question and shows the rows that match. The orders could not have been saved at install time, because they had not happened yet.",
    },
  ],
};

export const FUTURE_LESSONS: SeedLesson[] = [
  SATELLITES,
  INTERNET_SPEED,
  DATA_CENTERS,
  ROBOTS,
  PRINTING_3D,
  HOW_SOFTWARE_IS_MADE,
  DATA_AND_DATABASES,
];
