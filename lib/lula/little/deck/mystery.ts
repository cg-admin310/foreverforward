// The Night the Music Stopped: a mystery the reader solves. "{solo}" becomes
// the name of the reader's own robot. Words in [brackets] have a meaning in WORDS.

export const WORDS: Record<string, string> = {
  log: "A list a computer keeps of what it did and when.",
  backup: "A spare copy, in case the first one gets lost or broken.",
  network: "Computers joined together so they can send things to each other.",
  schedule: "A plan that says when things happen.",
  stream: "Sending music or video a little at a time, while somebody listens.",
  evidence: "Facts that help you prove what happened.",
};
export type Scene = "cover" | "booth" | "malik" | "bakery" | "datacenter";
export interface Chapter { t: string; art: Scene; text: string[] }
export interface Place { id: "malik" | "bakery" | "datacenter"; name: string; tease: string; chapter: Chapter; ask: string; options: [string, string, string]; right: string; clue: string }

export const TITLE = "The Night the Music Stopped";
export const START: Chapter[] = [
  { t: "Seven o'clock", art: "cover", text: [
    "Every night after dinner, your whole neighborhood turns on the same radio station. It isn't a fancy one. It's a little room on a roof, with one big speaker and a window that sticks.",
    "Tonight, people are dancing in the street. Mr. Tate is playing the good stuff. Then, right in the middle of a song, the music chops into pieces.",
    "\"Ba... ba-ba... b...\"",
    "Then nothing.",
    "Everybody looks up at the roof. Your robot, {solo}, looks at you.",
    "Up on the roof, somebody leans out of the window. It's Imani. She's ten, and she runs the Friday show.",
    "\"It did it again!\" she yells. \"Can you come up here?\"",
  ] },
  { t: "The booth", art: "booth", text: [
    "The booth is hot and full of records. Mr. Tate is tapping the side of the computer, which has never fixed anything.",
    "\"Third night in a row,\" he says. \"It stops. Then forty minutes later, it comes right back, like nothing happened.\"",
    "You look around. The lamp is on. The computer is on. The clock on the wall says 7:04.",
    "\"What time did it stop?\" you ask.",
    "Imani checks her notebook. She writes everything down. \"Monday, seven o'clock. Tuesday, seven o'clock. Tonight, seven o'clock.\"",
    "\"Not around seven?\"",
    "\"On the dot.\"",
    "Mr. Tate folds his arms. \"I'll tell you who it is. It's that boy Malik downstairs, with his game nights. All those screens! He's using up the whole [network].\"",
    "\"Or it's the bakery,\" says Imani. \"Their ice machine shakes the wall.\"",
    "The station sends its music over the same [network] everybody on the block uses. It's a [stream], so if it gets squeezed, the song breaks up.",
    "\"Give us an hour,\" you tell them. {solo} is already halfway out the window.",
  ] },
];
export const FIRST_CLUES = ["It stops at exactly 7:00 every night and comes back about 40 minutes later.", "The lights and the computer in the booth stay on the whole time."];

export const PLACES: Place[] = [
  { id: "malik", name: "Malik's place", tease: "Three screens, four friends, one loud game.",
    chapter: { t: "Malik's place", art: "malik", text: [
      "Malik opens the door with a headset around his neck. Behind him, three friends are yelling at a screen.",
      "\"Is this about the music?\" he says. \"Because everybody keeps looking at me about the music.\"",
      "\"Do you play every night at seven?\" you ask.",
      "\"Monday and tonight. On Tuesday I was at my grandma's. I didn't touch a game all day.\" He pulls out his phone and shows you a picture. There's a cake, a grandma and a clock on the stove that says 6:58. It's from Tuesday.",
      "\"Our game got slow tonight too,\" says one of his friends. \"Right at seven. We lost because of it.\"",
      "Malik shrugs. \"Nobody asked me that part.\"",
    ] },
    ask: "What does Malik's Tuesday tell you?", options: ["The music stopped on a night he wasn't playing, so his game isn't the cause", "He's hiding something, because he has a picture ready", "He should play on a different day"], right: "Right. If the music stops without him, he isn't what's stopping it. And his game slowed down at the same time.",
    clue: "Malik wasn't playing on Tuesday, but the music stopped anyway. His game slows down at 7:00 too." },
  { id: "bakery", name: "The bakery", tease: "An old ice machine that sounds like a truck.",
    chapter: { t: "The bakery", art: "bakery", text: [
      "You can hear the ice machine from the sidewalk. Inside, it's worse. The spoons are buzzing in their jar.",
      "\"She's older than I am,\" says Ms. Rosa, patting the machine. There's flour all over her arms. \"Runs all day long. Never stops. That's why my lemonade is so cold.\"",
      "\"All day?\" you ask. \"Not just at seven?\"",
      "\"Morning to midnight, baby.\"",
      "{solo} rolls up to the back wall. The machine's plug is in its own outlet, with its own wire. The bakery lights don't even blink.",
      "Ms. Rosa hands you a roll. \"My card reader is the one that acts up,\" she says. \"Every night, right when I'm closing. I close at seven.\"",
    ] },
    ask: "Could the ice machine be the cause?", options: ["Probably not. It runs all day, and the music only stops at 7:00", "Yes, because it's so loud", "Yes, because it's old"], right: "Right. If the machine caused it, the music would have trouble all day. Loud isn't the same as guilty.",
    clue: "The ice machine runs all day, not just at 7:00. The bakery's card reader has trouble at 7:00 too." },
  { id: "datacenter", name: "The data center", tease: "Where the whole block's network comes together.",
    chapter: { t: "The data center", art: "datacenter", text: [
      "Ms. Okafor works nights. She meets you at the door with two cold drinks and a badge that says you're a guest.",
      "Inside, it's all tall racks and moving air. \"This one is your block,\" she says, and crouches beside it. The lights on the front are blinking slowly.",
      "\"Can you see what it was doing at seven?\"",
      "\"I can see what it was doing any time you like. It keeps a [log].\" She turns the screen toward you.",
      "6:58, quiet. 6:59, quiet. 7:00, JOB STARTED: COPY ALL SONGS. 7:41, JOB FINISHED.",
      "\"Huh,\" says Ms. Okafor. She scrolls back. Tuesday, 7:00. Monday, 7:00. Before that, nothing.",
      "\"What's it copying?\" you ask.",
      "\"Every song that station owns. It's a [backup]. A good idea, too. Somebody set it up on Sunday.\" She looks at the clock. \"They just didn't think much about the [schedule].\"",
    ] },
    ask: "What started on Monday that wasn't there before?", options: ["A job that copies every song at 7:00", "A new kind of music", "A storm"], right: "Right. A huge copy job, every night at 7:00, done by 7:41. That's a very good match.",
    clue: "The log shows a job that copies every song. It starts at 7:00, ends at 7:41, and began on Monday." },
];

export const CASE = {
  ask: "What's stopping the music?",
  options: [
    { t: "The nightly backup is filling up the network", right: true, say: "" },
    { t: "Malik's game nights", right: false, say: "Look at Tuesday again. He was at his grandma's, and the music still stopped." },
    { t: "The bakery's ice machine", right: false, say: "It runs all day long. What only happens at 7:00?" },
    { t: "The power keeps going out", right: false, say: "Check your first clues. The lights and the computer stayed on." },
  ],
  prove: "Now prove it. Which two clues are your best evidence?",
  /** Places in the clue list: 0 and 1 from the booth, then malik, bakery, datacenter. */
  best: [0, 4],
  nudge: "Those are true, but they show who didn't do it. Find the two that match each other's times.",
  fix: {
    ask: "How do you fix it?",
    options: [
      { t: "Move the backup to 3 in the morning", right: true, say: "" },
      { t: "Turn the backup off for good", right: false, say: "The music would play. But if the computer broke, every song would be gone. Can you keep the backup and the music?" },
      { t: "Tell the whole block to stay off the network at 7:00", right: false, say: "That's a lot of people giving something up. Is there one thing you could change instead?" },
    ],
  },
};
export const END: Chapter = { t: "Eight o'clock", art: "cover", text: [
  "You climb back through the sticky window and tell them what you found. You show them the times. Nobody says anything for a second.",
  "\"Sunday,\" says Mr. Tate slowly. \"I set that up on Sunday. I was scared of losing my records.\" He rubs his beard. \"I picked seven because that's when I sit down.\"",
  "\"It's a good idea,\" you say. \"It just needs a better time.\"",
  "Ms. Okafor is on the speaker. You read her the new time and she types it in. 3:00 a.m. Nobody dances at 3:00 a.m.",
  "Mr. Tate puts on his cap. \"Hold the booth,\" he tells Imani, and he goes downstairs. From the window, you can see him knock on Malik's door. You can't hear what he says. But it takes a while, and at the end they shake hands.",
  "The next night, at 6:59, the whole block is standing in the street, looking up.",
  "Seven o'clock.",
  "The song keeps going.",
  "Imani leans into the microphone. \"This next one was picked by Malik,\" she says. {solo} is already dancing.",
] };
export const JOB = "What you just did is called troubleshooting. IT teams do it every day: write down when it happens, rule things out, read the log, change one thing.";
