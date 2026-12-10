-- Course text pass (2026-12-07): long paragraphs split or tightened, and lab debriefs
-- for the two scene steps that had none. Generated from scripts/network-content.
-- One transaction: every row must match, or nothing changes.
DO $$
DECLARE v_course uuid; n int;
BEGIN
  SELECT id INTO v_course FROM net_courses WHERE slug = 'father-forward-project';
  IF v_course IS NULL THEN RAISE EXCEPTION 'course father-forward-project not found'; END IF;
  UPDATE net_course_items SET body = $t$Men don't usually ask each other for this. Ask anyway. Pick one man (a friend, a brother, a cousin or a coworker) to check in with once a week during this course. He doesn't have to take it. Each week he asks whether you did what you said, and you ask him the same. Do the first two today.$t$ WHERE course_id = v_course AND seed_key = 'start-partner';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step start-partner: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$What you just traced is a network technician's day: the modem, the router, the switches, the Wi-Fi and every cable in between. When a store's registers go down or an office loses email, a network tech works back link by link, the way you just did.

At home the move is the same. When the Wi-Fi drops, don't guess. Start at the device that's dark and work back toward the internet: the device, the router, the modem, the line.

If the other devices still work, the problem is at the dark one. If nothing works and the modem's lights look wrong, it's the modem or the line. Say each step out loud so the kids learn the order too.

> **Where this goes:** Network technician, the second rung. The national median pay for computer network support specialists is $76,220 a year (US Bureau of Labor Statistics, May 2025). People usually get there after time in support work.

Want your hands on it first? Forever Forward's Networking Live is a hands-on half day, free for the people in it. You build and test your own network cable, wire up a rig that sends video over ethernet, then see that same skill running the giant LED screen at Cosm in Inglewood.$t$ WHERE course_id = v_course AND seed_key = 'signal-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step signal-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$You just watched something most adults never see. A request split into packets, took different roads and landed in the right place because of an address. DNS turned the name you typed into that address, like the contacts list on your phone.

You also saw the catch: on shared Wi-Fi, other people can see which sites you visit. They mostly can't read what you send, because most sites and apps scramble it. That's what the padlock or "https" in the address means.

So on free Wi-Fi, the bigger dangers are a fake hotspot and a fake site. The padlock means the connection is private, not that the site is the real one.

A VPN, a private tunnel, hides where you're going from whoever runs the Wi-Fi. It's one more layer, not the thing that makes banking safe.

The family version: free Wi-Fi isn't free of risk. Ask the staff for the network's real name, use the real app, and save the banking for home when you can.$t$ WHERE course_id = v_course AND seed_key = 'private-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step private-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$This is the part of the course closest to my own work.

You've heard people say a photo is "saved to the cloud." The cloud is a real building. You may have driven past one without knowing it: big and plain, few windows, a serious fence, and a lot of power running in.

Inside are rows of servers, the cooling that keeps them from overheating, and the backup power that keeps them running when the grid doesn't.

I want you to see it because it changes how you think about your family's things. It's concrete, steel, cable, and people who show up every day to keep it running. A lot of that work is hands-on.

Follow a photo in, then take a shift keeping it safe.$t$ WHERE course_id = v_course AND seed_key = 'datacenter-open';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step datacenter-open: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$The rule I want you to keep: **anything that matters lives in at least two places.** Photos on the phone and in the cloud.

Papers in a safe spot at home, and a clear photo or scan of each in a protected cloud folder, so if an original is lost you still have the numbers and details to replace it. One copy is one bad day away from gone.

Three things to know before you count on it:

- **A backup only saves what it has already copied.** Most phones copy new photos when they're on Wi-Fi, so a day of pictures with no signal isn't saved until the phone gets back on. Check that backup is really on: on an iPhone, open Settings, tap your name, then iCloud. On most Android phones, open the Photos app and tap your profile picture.
- **Your account is the key.** A reused password and no two-step sign-in moves the family photos from the edge of the sink to a storage unit with a cheap lock. We'll fix that before this chapter is done.
- **Extra space costs money.** Before you pay for more, clear out the duplicates and the blurry ones, and check whether a plan you already pay for includes storage.$t$ WHERE course_id = v_course AND seed_key = 'cloud-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step cloud-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$The machine learned exactly what it was shown, lopsided parts included. It didn't decide to be unfair. It found the pattern in front of it and repeated it with confidence.

So ask one question about any AI that makes decisions touching your family: what was it trained on? A tool that screens job applications, flags a bank charge or recognizes faces is only as good as its examples.

When the examples leave people out, the people left out get worse results. Asking that question makes you useful at work, at the bank and at your kid's school.

At home, the lesson runs the other way. You are your kids' training data. Not your speeches: your patterns. If you want them to handle frustration, money and mistakes a certain way, the surest way is to let them watch you do it.$t$ WHERE course_id = v_course AND seed_key = 'ai-learns-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step ai-learns-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$The computer didn't slip. It did exactly what the steps said, and the steps didn't say what was meant.

That's why AI writing code doesn't take the person out of it. A vague request gets a program that runs fine and does the wrong thing, like the coach who asked for "over 100" and meant "100 or more." The typing is getting cheaper. The thinking is the job.

It's the same at a help desk. A user says "the system is broken." You find out what they did, what they expected, and where the two split. That's debugging, with a person instead of a program.

Now look around your house. The doorbell, the cameras, the TV, the smart plugs: each one is a small computer running somebody's steps, on the same Wi-Fi as your bank app. Each needs a password you chose and its updates. That's in this week's mission.

> **Where this goes:** Systems and network administrator, the third rung: the servers, accounts and networks everything else depends on. The national median pay is $99,130 a year (US Bureau of Labor Statistics, May 2025). Many get there from support work, with experience and certifications. Career Forward puts you in the room with people who hire for it.$t$ WHERE course_id = v_course AND seed_key = 'software-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step software-back: % rows', n; END IF;
  UPDATE net_course_modules SET guide = jsonb_set(coalesce(guide, '{}'::jsonb), '{debriefs}', $t$[{"stepKey":"start-try","ask":["Which cable was broken, and how did you find it?","Where did you start looking, and why there?"],"lookFor":"He started at a dark device and worked back toward the internet. Checking boxes at random is the habit to unlearn."},{"stepKey":"start-partner","ask":["Who did you pick, and why him?","What day and time did you set?"],"lookFor":"A real name and a real day. 'I'll figure it out' means help him pick someone before he leaves the room."}]$t$::jsonb) WHERE course_id = v_course AND seed_key = 'start';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'chapter start: % rows', n; END IF;
  SELECT id INTO v_course FROM net_courses WHERE slug = 'tech-ready-youth';
  IF v_course IS NULL THEN RAISE EXCEPTION 'course tech-ready-youth not found'; END IF;
  UPDATE net_course_items SET body = $t$Think about a game you like. There's what you can hold: the console, the controller, the screen. And there's the game itself, which isn't a thing at all. It's instructions somebody wrote.

The same console runs a racing game, a horror game or a music app. The machine didn't change. The instructions did. When a patch drops overnight and a glitch disappears, nobody touched your console. Somebody changed the instructions.

That split tells you what kind of problem you have when something breaks, and whether it costs anything to fix. It's also where your opportunity is.

You can't build a phone factory in your bedroom, but you can make a game or an app with free tools, right in a browser.

Here's how the two halves fit together, and why your phone keeps asking to update.$t$ WHERE course_id = v_course AND seed_key = 'hwsw-open';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step hwsw-open: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Everybody ends up with a setup: the earbuds you won't leave home without, a controller, maybe a second screen, a mic or a keyboard you picked for how it sounds.

It's also where things break at the worst time. The earbuds won't connect right before practice. The printer does nothing the night a paper is due. The monitor says "no signal."

All of those come down to one idea: every device needs the right connection. Some plug into a port. Some connect over Bluetooth once they're paired.

Your internet can come over Wi-Fi or over a network cable straight to the router, and the cable is steadier when you're live. Chapter 3 shows why.

Build a setup you could actually go live from.$t$ WHERE course_id = v_course AND seed_key = 'setup-open';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step setup-open: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$There are more devices online than people on Earth: phones, consoles, doorbells, traffic lights, the card reader at the corner store. Every one needs a path to the internet.

You use that path all day, and most people treat it like weather: it works or it doesn't, and nobody knows why.

It isn't weather. It's a few boxes, some cables and some radio waves, following rules you can learn in an afternoon. The people who know those rules build the networks for schools, hospitals, stadiums and whole cities.

Start with the one where you live.$t$ WHERE course_id = v_course AND seed_key = 'home-open';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step home-open: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$The modem brings the internet in, the router shares it, and every device needs a path back to both. Break one link and everything behind it goes dark, even when the devices are fine.

It's also why your streaming setup put the internet on a cable: a cable doesn't fight walls and distance the way Wi-Fi does.

Network technicians don't guess. They start at what's broken and trace it back toward the internet, one link at a time. Every school, store and hospital needs people who can do that.

> **Where this goes:** Network technician. Start with this chapter's mission at home. At 16 and up, Future Tech Lab covers networking fundamentals hands-on, then has you run the network for a gaming tournament.$t$ WHERE course_id = v_course AND seed_key = 'home-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step home-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Up there, height decides everything. Through high orbit, every reply comes back about half a second late: fine for a movie, painful on a call.

Low orbit is fast, but each satellite circles Earth in about 95 minutes and is overhead for only a few of them, so it takes thousands, handing your connection from one to the next. Too few, and the call drops.

Internet from space still costs more than cable in most places. But it reaches places cables never will, and every satellite needs people to design it, launch it, track it and keep it talking to the ground.

> **Where this goes:** Space and satellite tech. Try this now: [NASA's Spot the Station](https://www.nasa.gov/spot-the-station/) tells you when the space station passes over your city. At 16 and up, Future Tech Lab has you track live satellites in low Earth orbit.$t$ WHERE course_id = v_course AND seed_key = 'space-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step space-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Apps run questions like yours every second. Now turn that around. An app that keeps a table about you can ask questions about you: what time you're usually online, which videos you replay.

That's how a feed learns, and why data about you is worth something. Ask two questions about any app:

- **What does it keep?** Look in its settings and its privacy page. Many apps let you see or download what they hold.
- **Who can see it?** In a good database, permissions give each person only what they need. A coach sees the whole roster. A parent sees their own kid.

> **Where this goes:** Data analysis. Every school, team and business runs on tables, and people who can ask them good questions are needed everywhere. A free spreadsheet is a fine place to start.$t$ WHERE course_id = v_course AND seed_key = 'data-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step data-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$You know people who say everything with total confidence. Sometimes they know what they're talking about. Sometimes they're making it up, and you've gotten good at telling which.

Chatbots are harder to read. Right or completely wrong, they sound exactly the same.

You might already use one to explain something a teacher went over too fast, get ideas for a project or figure out why some code won't run.

Using them well is a real skill, and using a tool is different from being used by it. If you don't know how it comes up with answers, you can't tell when to trust it. So build a sentence the way it does.$t$ WHERE course_id = v_course AND seed_key = 'chatbots-open';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step chatbots-open: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$A chatbot picks a likely next word, then another, then another. Most of the time likely words are true words. When they aren't, it doesn't notice, and it says the wrong thing as calmly as the right thing.

Some can search the web and show sources, but they can still misread a page or answer without searching.

So use it like someone who knows how it works:

- **Check anything you'll repeat as fact.** Names, dates, numbers and quotes are where it slips. If it shows a source, open it and make sure it says what the chatbot claims.
- **Check the rules first.** Many chatbots require you to be 13 or older and need a parent's or guardian's OK under 18. Use one your school or family allows.
- **Keep private stuff out.** No passwords, no address, nothing about your friends.

> **Where this goes:** Building with AI. Developers are building chatbots into apps, games and tools. The ones who know where they fail build the ones people can trust.$t$ WHERE course_id = v_course AND seed_key = 'chatbots-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step chatbots-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Now you can name what's around you. Sneakers on your feet through the camera is AR, and a headset that drops you into a game is VR.

The chip in the remote, the microwave and the drum pad is a microcontroller, running one loop over and over: read a sensor, decide, act.

That loop runs through the rest of this chapter. Next: give that tiny computer a body.

> **Where this goes:** Embedded systems and AR development. Try this now: [Tinkercad](https://www.tinkercad.com) has a free circuits simulator in your browser, where you wire a virtual microcontroller and nothing can break. It needs an account, so check with a parent or guardian first.$t$ WHERE course_id = v_course AND seed_key = 'newtech-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step newtech-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Nobody gets a robot right on the first try. Robotics engineers spend most of their time doing what you just did: watching rules fail and fixing them.

Every robot, from a warehouse arm to a Mars rover, runs a bigger version of sense, decide, act. Your machine's maker arm works the same way.

Robots are changing a lot of jobs. The people who design, program, test and fix them help decide what robots are used for, and when a person stays in charge.

> **Where this goes:** Robotics. Ask whether your school has a robotics team or club. At 16 and up, Future Tech Lab has you assemble and program a robot with your team, then watch its first run on its own.$t$ WHERE course_id = v_course AND seed_key = 'robots-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step robots-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Each trade you just made was a design decision: speed for smoothness, plastic for strength. How strong does it need to be? How fast do I need it? What shape will print without sagging?

Designers and engineers ask those questions all day, and every one of them learned that a printer can't lay plastic on thin air.

Printing is only half of it. The object has to be designed first. Free 3D design tools like Tinkercad run in a web browser, and a keychain is a fine first design. Some schools and public libraries have a printer you can ask about.

> **Where this goes:** Product design and engineering. At 16 and up, Future Tech Lab has you design in CAD and print on real machines: fail fast, print again.$t$ WHERE course_id = v_course AND seed_key = 'printing-back';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step printing-back: % rows', n; END IF;
  UPDATE net_course_items SET body = $t$Where did time go fastest? Here's where each chapter leads, with a first step that works at any age:

- **The machine:** hardware and IT support. Help someone at home fix a device, or ask about your school's IT or computer repair class.
- **The signal:** networking. Map your home network, then ask your computer teacher how the school's network runs.
- **The vault:** cybersecurity and cloud. Look for a cyber club or competition team at school.
- **The mind:** AI and data. Train a model in [Teachable Machine](https://teachablemachine.withgoogle.com), or sort a real list in a free spreadsheet.
- **The maker:** software, robotics and design. Build a game in [Scratch](https://scratch.mit.edu) or [MakeCode Arcade](https://arcade.makecode.com), or a design in [Tinkercad](https://www.tinkercad.com). Join a robotics team if your school has one.

**At any age**, Forever Forward's free [Future Tech Sessions](/programs/future-tech-sessions) are 90-minute hands-on sessions around Los Angeles. Bring an adult.

**At 16 and up**, [Future Tech Lab](/programs/future-tech-lab) puts this whole course in your hands: tear down a PC, build robots, direct AI, print your designs, track satellites, go inside a real tech company and run a gaming tournament on rigs you set up.

It's eight weeks, after school and on Saturdays, and free for the teens in it: we open enrollment when a class is funded.$t$ WHERE course_id = v_course AND seed_key = 'file-paths';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'step file-paths: % rows', n; END IF;
  UPDATE net_course_modules SET guide = jsonb_set(coalesce(guide, '{}'::jsonb), '{debriefs}', $t$[{"stepKey":"future-teaser","ask":["What did you find inside, and which part surprised you?","Which part do you think matters most for games?"],"lookFor":"They can point to the processor, memory and storage, even without the right names yet. Chapter 2 teaches the names."}]$t$::jsonb) WHERE course_id = v_course AND seed_key = 'future';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'chapter future: % rows', n; END IF;
  RAISE NOTICE 'Course text pass applied';
END $$;
