// The Mystery Room: every case, in the same shape. The Night the Music Stopped
// has its own file. "{solo}" becomes the reader's own robot, and a word in
// [brackets] has a meaning in WORDS.

import { CASE, END, FIRST_CLUES, JOB, PLACES, START, TITLE, WORDS as MUSIC_WORDS } from "./mystery";
import { MYSTERY_KEY } from "./deck";

export type SceneId = "cover" | "booth" | "malik" | "bakery" | "datacenter" | "g-cover" | "g-room" | "g-desk" | "g-pet" | "g-heat" | "j-cover" | "j-board" | "j-tomas" | "j-log" | "j-tablets";
export interface CaseChapter { t: string; art: SceneId; text: string[] }
export interface CasePlace { id: string; name: string; tease: string; chapter: CaseChapter; ask: string; options: [string, string, string]; right: string; clue: string }
type Answer = { t: string; right: boolean; say: string };
export interface Case {
  id: string;
  key: string;
  title: string;
  /** What everybody is asking. */
  hook: string;
  start: CaseChapter[];
  /** The button at the end of each opening chapter. */
  next: string[];
  first: string[];
  places: CasePlace[];
  solve: { ask: string; options: Answer[]; prove: string; best: number[]; nudge: string; fix: { ask: string; options: Answer[] } };
  end: CaseChapter;
  job: string;
}

export const WORDS: Record<string, string> = {
  ...MUSIC_WORDS,
  sensor: "A part that notices something, like heat, light or movement, and tells a machine.",
  vent: "An opening in a wall or floor that lets air through.",
  account: "Your own spot in an app or website, with your name on it.",
  password: "A secret that proves it's you.",
  device: "A phone, tablet or computer.",
};

export const CASES: Case[] = [
  { id: "music", key: MYSTERY_KEY, title: TITLE, hook: "Every night at seven, the neighborhood radio station goes quiet. Everybody has somebody to blame.", start: START, next: ["Climb up to the roof", "Start looking"], first: FIRST_CLUES, places: PLACES, solve: CASE, end: END, job: JOB },
  {
    id: "room-12", key: "sd:mystery:room-12", title: "The Ghost in Room 12", hook: "The school is locked. Nobody's inside. So who keeps turning on the lights?",
    start: [
      { t: "Across the street", art: "g-cover", text: [
        "You can see the school from your kitchen. At night it's a big dark box, except for the little red EXIT signs.",
        "Tonight, you're drying the last plate when a window lights up. Second floor, third from the left.",
        "\"Room 12,\" you say. {solo} rolls up onto the counter to see.",
        "You watch for ten minutes. Nobody walks past the window. Then the light goes off. A little later, it comes on again.",
        "By lunch the next day, the whole fourth grade is talking about it.",
        "\"It's a ghost,\" says Devin, with his mouth full. \"My brother saw it too. It's been doing it all week.\"",
        "Your friend Lena puts down her sandwich. Room 12 is her classroom. \"I have to do my report in there,\" she says. \"On Friday. Alone, at the front.\" She looks right at you. \"Please find out what it is.\"",
      ] },
      { t: "Room 12", art: "g-room", text: [
        "In the daytime, Room 12 is about as spooky as a sandwich. There are desks and a reading rug. Forty paper planets hang from the ceiling on strings. Lena's class put them up last Monday morning, and they look great.",
        "\"Where's the light switch?\" you ask.",
        "\"There isn't one,\" says Lena. She points to a small white dome in the corner of the ceiling. \"It's a [sensor]. It turns the lights on when something warm moves. If nothing moves for ten minutes, they go off.\"",
        "You walk under it and wave. {solo} waves too.",
        "\"Which nights did it happen?\"",
        "Lena counts on her fingers. \"Monday, Tuesday, Wednesday. Not Thursday. We watched on Thursday, and it stayed dark the whole night. Then Friday, and all weekend.\"",
        "\"What was different about Thursday?\"",
        "\"Nothing. It was a nice night. It was so warm that we sat on the steps.\"",
        "You write that down twice.",
      ] },
    ],
    next: ["Go up to Room 12", "Start looking"],
    first: ["A sensor turns on the lights in Room 12 when something warm moves. It started on Monday.", "The lights came on every night but Thursday. Thursday was warm outside."],
    places: [
      { id: "desk", name: "The front office", tease: "The doors keep a list of who comes and goes.",
        chapter: { t: "The front office", art: "g-desk", text: [
          "Mrs. Bell runs the front office. She knows everybody's name, and she has a jar of pens with flowers taped to them so nobody will walk off with one.",
          "\"Somebody could be sneaking in,\" you say. \"Devin keeps saying he did it. Then he says it's a ghost.\"",
          "\"Devin says a lot of things.\" Mrs. Bell turns her screen around. \"Every door in this building keeps a [log]. If one opens, it writes down the time.\"",
          "You read it together. On Monday, the last door closed at 6:02. Tuesday, 5:58. On Wednesday, the custodian locked up at 6:10. After that, there's nothing until morning. It's the same all week.",
          "\"So nobody was in the building,\" you say.",
          "\"Nobody who uses doors,\" says Mrs. Bell, and wiggles her eyebrows.",
        ] },
        ask: "What does the door log tell you?", options: ["Nobody went in at night, so a person isn't doing it", "Devin climbed in through a window", "The log must be broken"], right: "Right. No door opened after about six, any night. Whatever moves in Room 12 was already in there.",
        clue: "The door log shows that nobody came in after 6:10 on any night." },
      { id: "pet", name: "The science room", tease: "Biscuit the hamster has escaped before.",
        chapter: { t: "The science room", art: "g-pet", text: [
          "Biscuit is round, gold and famous. Last year she got out and lived in the piano for two days.",
          "\"She's warm,\" you tell {solo}. \"And she moves.\" It's a good theory. You both look at the cage.",
          "Mr. Haddad is feeding the fish. \"I put a new lock on that door after the piano,\" he says. \"And her wheel has a counter on it. It's for our math unit.\"",
          "He shows you the chart on the wall. Biscuit ran on Monday night. She ran on Tuesday, on Wednesday and on Thursday. Thursday was her best night of the year: nine thousand turns.",
          "\"She was in here running the whole night?\" you ask. \"Even on Thursday?\"",
          "\"She's training for something,\" says Mr. Haddad. \"She won't say what.\"",
        ] },
        ask: "Could it be Biscuit?", options: ["No. She was on her wheel every night, even when the lights stayed off", "Yes. Hamsters can open locks", "Yes. She only runs on Thursdays"], right: "Right. If Biscuit were doing it, the lights would have come on Thursday too. She was in her cage all along.",
        clue: "Biscuit was in her cage, running on her wheel, every single night. Thursday too." },
      { id: "heat", name: "The boiler room", tease: "It clanks. It hisses. It keeps a schedule.",
        chapter: { t: "The boiler room", art: "g-heat", text: [
          "The boiler room is under the gym. Mr. Ortiz keeps it so clean that you could eat lunch in there, and he does.",
          "\"The heat?\" he says. \"It takes care of itself. When a room gets cold at night, a fan comes on and pushes warm air up through the [vent].\"",
          "\"Is there a vent in Room 12?\"",
          "\"Right in the floor, by the reading rug. It's a strong one. It'll blow your hat off.\" He taps a small screen on the wall. \"Here's this week. Monday, it ran on and off all night. Tuesday, Wednesday, the same.\"",
          "\"And Thursday?\"",
          "Mr. Ortiz scrolls. \"Never came on. It was seventy degrees out. Didn't need it.\"",
          "You think about the reading rug, and what's hanging over it. {solo} makes a small excited noise.",
        ] },
        ask: "What's special about Thursday?", options: ["The heater never came on, and the lights didn't either", "Mr. Ortiz was off that day", "It was too dark to see"], right: "Right. When the fan blew, the lights came on. When the fan rested, so did the ghost.",
        clue: "The heater blew warm air into Room 12 every night except Thursday. The vent is under the paper planets." },
    ],
    solve: {
      ask: "Who, or what, is the ghost?",
      options: [
        { t: "Warm air is moving the paper planets, and the sensor sees them", right: true, say: "" },
        { t: "Devin is sneaking in", right: false, say: "He'd love you to think so. But check the door log. Did anybody come in?" },
        { t: "Biscuit the hamster got out", right: false, say: "She has a good excuse. Where was she on Thursday night?" },
        { t: "It's a real ghost", right: false, say: "A ghost that takes warm nights off? What else in this building took Thursday off?" },
      ],
      prove: "Now prove it. Which two clues are your best evidence?",
      best: [1, 4],
      nudge: "Those are true, but they rule somebody out. Find the two that both have the same day off.",
      fix: {
        ask: "How do you fix it?",
        options: [
          { t: "Move the planets away from the vent", right: true, say: "" },
          { t: "Turn off the heat at night", right: false, say: "It would work until the pipes froze. Is there something smaller you could change?" },
          { t: "Take out the sensor", right: false, say: "Then nobody could turn the lights on at all. The sensor is doing its job. What's fooling it?" },
        ],
      },
    },
    end: { t: "Lights out", art: "g-room", text: [
      "You don't just tell them. You show them.",
      "The next afternoon, Mr. Ortiz pulls down the shades in Room 12, and everybody holds very still. Ten minutes is a long time to hold still. Devin nearly explodes. Click. The lights go off.",
      "\"Now,\" you say into the walkie-talkie.",
      "Down under the gym, Mr. Ortiz turns on the fan. Warm air whooshes up through the floor. Saturn starts to swing. Jupiter bumps into Mars. Forty paper planets begin to dance.",
      "Click. The lights come on.",
      "Nobody screams. Well, Devin does, a little.",
      "It takes six kids and one tall ladder to move the whole solar system to the other side of the room. That night, you and Lena sit on the front steps in your coats and watch the third window from the left. It stays dark.",
      "\"I kind of miss it,\" says Lena.",
      "On Friday, she stands at the front of Room 12 and gives her report. She's changed the topic. It's called How to Catch a Ghost, and {solo} gets to hold the pointer.",
    ] },
    job: "People really do this. Building technicians look after the sensors, fans and doors in big buildings. When a sensor acts strangely, they ask what it could be seeing.",
  },
  {
    id: "being-jada", key: "sd:mystery:being-jada", title: "Who's Being Jada?", hook: "Jada's account keeps posting things Jada didn't write. The class is mad at the wrong person.",
    start: [
      { t: "King of dogs", art: "j-cover", text: [
        "Your class has a message board. Mostly it's homework questions, and pictures of people's pets in hats.",
        "On Wednesday, a message shows up from Jada. It says: my dog is the KING of dogs.",
        "It's a little odd. Jada has a cat.",
        "On Thursday, there's another one. BANANA. Then, one minute later: BANANA BANANA.",
        "On Friday, it stops being funny. The message says: NO RECESS EVER AGAIN. By the time you get to your desk on Monday, half the class isn't speaking to her.",
        "\"I didn't write it!\" says Jada. Her eyes are red. \"I didn't write any of it. Somebody is being me.\"",
        "{solo} looks at you. You've already got your notebook open.",
      ] },
      { t: "What Jada knows", art: "j-board", text: [
        "You sit down with Jada on the steps. First, you ask what you always ask. When?",
        "She's written it all down. The dog was Wednesday at 3:31. The bananas were Thursday at 3:44. No recess was Friday at 3:20.",
        "\"Always after school,\" you say. \"Where are you at that time?\"",
        "\"Swim team. Every day, from 3:15 to 4:30. My phone's in my locker, and I'm in the pool. Ask anybody.\"",
        "\"Does anybody know your [password]?\"",
        "\"No! I made a really good one. I didn't even tell my mom, and she asked.\"",
        "\"It's Tomas,\" says a voice behind you. It's Reggie. \"He's good at computers. He said he could hack the board if he wanted to. He said it at lunch.\"",
        "\"Saying it isn't doing it,\" you tell him. But you write it down.",
      ] },
    ],
    next: ["Talk to Jada", "Start looking"],
    first: ["The strange messages all went up between 3:15 and 4:00, after school.", "Jada was at swim practice every time. She never told anybody her password."],
    places: [
      { id: "tomas", name: "Tomas's kitchen", tease: "He did say he could hack it.",
        chapter: { t: "Tomas's kitchen", art: "j-tomas", text: [
          "Tomas opens the door, sees your notebook, and groans. \"I was bragging,\" he says. \"I can't hack anything. I can barely print.\"",
          "\"Where were you on Friday at 3:20?\"",
          "\"Here. I talk to my aunt every day after school. She lives in Lisbon, and it's the only time she's awake and I'm home.\" He holds up his phone. There's a list of calls. Wednesday, 3:10 to 3:50. Thursday, 3:10 to 3:55. Friday, 3:10 to 4:05.",
          "\"You could type and talk,\" you say. You have to ask.",
          "\"She makes me cook with her,\" says Tomas. He holds up his hands. They're covered in flour. \"Both of us, on video. We made custard tarts.\"",
          "He gives you one. It's the best thing you've eaten all week. You try not to let that count as evidence.",
        ] },
        ask: "What do you know about Tomas now?", options: ["He was busy on a video call each time a message went up", "He's guilty, because he bragged", "He's guilty, because he gave you a tart"], right: "Right. A list of calls is a fact. A brag at lunch is only a brag.",
        clue: "Tomas was cooking on a video call with his aunt each time. He only said he could hack it." },
      { id: "log", name: "Ms. Adeyemi's desk", tease: "The board remembers where every message came from.",
        chapter: { t: "Ms. Adeyemi's desk", art: "j-log", text: [
          "Ms. Adeyemi runs the class board. \"I can't read anybody's password,\" she says. \"Nobody can. That's on purpose. But I can see which [device] a message came from.\"",
          "She finds the dog message. LIBRARY TABLET 4.",
          "She finds the bananas. LIBRARY TABLET 4.",
          "No recess. LIBRARY TABLET 4.",
          "\"Did somebody guess Jada's password?\" you ask.",
          "Ms. Adeyemi looks. \"No. There's not one wrong try. There's just one sign-in on that tablet, and it's the right password. It's from last Tuesday, at 2:50. That's when our class was in the library.\"",
          "\"So Jada signed in herself. And then what?\"",
          "\"And then nothing,\" says Ms. Adeyemi. She raises one eyebrow. \"I don't see a sign-out.\"",
        ] },
        ask: "What does the log show?", options: ["Jada signed in on Tablet 4 and never signed out", "Somebody guessed her password", "Jada has a secret twin"], right: "Right. Nobody broke in. The door was left open.",
        clue: "Every message came from Library Tablet 4. Jada signed in there on Tuesday and never signed out." },
      { id: "tablets", name: "The library", tease: "It gets loud in there after school.",
        chapter: { t: "The library", art: "j-tablets", text: [
          "It's 3:15, and the library is full of very small people.",
          "\"After-school club,\" says the librarian, Mr. Coles, stepping over a shoe. \"First graders. They're here until four, every day but Monday. They get twenty minutes each on the tablets, and they guard them like dragons.\"",
          "You look along the table. Tablet 1. Tablet 2. Tablet 3.",
          "Behind Tablet 4 there's a boy with no front teeth. The name tag on his shirt says MICAH. He's typing with one finger, extremely hard.",
          "\"What are you writing?\" you ask him.",
          "\"Letters to the big kids,\" says Micah. He beams. \"They write back! One of them put a hat on a cat!\"",
          "\"Do you have a pet, Micah?\"",
          "\"I have a DOG,\" says Micah. \"He's the king.\"",
          "{solo} has to turn around and face the wall for a minute.",
        ] },
        ask: "What does Micah think he's doing?", options: ["Writing friendly letters to the older kids", "Getting Jada in trouble", "Hacking the school"], right: "Right. He has no idea it says Jada at the top. He's six, and he's making friends.",
        clue: "First graders use the library tablets from 3:15 to 4:00. Tablet 4 is Micah's favorite, and he loves his dog." },
    ],
    solve: {
      ask: "Who's being Jada?",
      options: [
        { t: "Micah, on a tablet where Jada is still signed in", right: true, say: "" },
        { t: "Tomas hacked her account", right: false, say: "He was up to his elbows in flour. And did the log show anybody guessing a password?" },
        { t: "Jada wrote them and forgot", right: false, say: "She was in the pool, and her phone was in a locker. Check where the messages came from." },
        { t: "The message board is broken", right: false, say: "It's working fine. It even wrote down which tablet was used. Which one was it?" },
      ],
      prove: "Now prove it. Which two clues are your best evidence?",
      best: [3, 4],
      nudge: "Those are true, but they don't lead to anybody. Find the two that are about the same tablet.",
      fix: {
        ask: "How do you fix it?",
        options: [
          { t: "Sign Jada out of Tablet 4 and help her pick a new password", right: true, say: "" },
          { t: "Keep the first graders off the tablets", right: false, say: "Micah didn't do anything wrong. Next week it could be anybody at that tablet. What was really left open?" },
          { t: "Shut down the class board", right: false, say: "Then nobody gets to see cats in hats. Is there one small thing that would stop this?" },
        ],
      },
    },
    end: { t: "Dear big kids", art: "j-cover", text: [
      "Jada taps SIGN OUT on Tablet 4. It takes one second. \"That's it?\" she says. \"That's all it was?\"",
      "She picks a new password, too. She doesn't tell you what it is. You're proud of her.",
      "In class the next day, you stand up and go through it, clue by clue: the times, the tablet, the sign-in with no sign-out. When you get to the part about the dog, somebody starts to giggle. Then everybody does.",
      "\"What about no recess?\" asks Reggie.",
      "\"Friday,\" says Jada. \"I asked him. He was sad because the next day was Saturday.\"",
      "Reggie looks at his shoes for a while. Then he goes over to Tomas's desk, and to Jada's, and says something at each one. You don't write that part down.",
      "Ms. Adeyemi puts a new sign by the tablets. DONE? SIGN OUT! She lets Micah draw the picture on it. It's a dog with a crown.",
      "And on the class board, there's a new [account], set up by a teacher. It gets one message that first day. It says: hi big kids. it is ME this time.",
      "Forty-one people write back.",
    ] },
    job: "Security teams do this every day. When an account acts strangely, they read the sign-in log before they blame anybody. A lot of the time, it's somebody who forgot to sign out. Do you sign out on shared tablets?",
  },
];
export const mysteryCase = (id: string) => CASES.find((c) => c.id === id);
export const solved = (done: string[]) => CASES.filter((c) => done.includes(c.key)).length;
export const RANKS = ["New detective", "Clue finder", "Case cracker", "Chief detective"];
