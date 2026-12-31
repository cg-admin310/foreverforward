// Three more high school courses: science, talk and mind. Same shape and rules
// as academy.ts.
//
// Facts they lean on, so the next person can check them:
//  - Driving: 1 mph is 1.467 feet per second (rounded to 1.5 in the lessons).
//    Reaction distance grows with speed, braking distance with speed squared.
//    Kinetic energy is half of mass times speed squared. Force times time is
//    the change in momentum.
//  - Sleep: 8 to 10 hours for ages 13 to 18 is the American Academy of Sleep
//    Medicine's advice, which the CDC repeats. Caffeine's half-life in most
//    people is around five hours.
//  - Study: quizzing yourself and spacing sessions out both beat rereading in
//    decades of memory research.
// Nothing here is medical advice, and the mind course says where to go when
// stress is more than a lesson can help with.

import type { AcademyCourse, Item } from "./academy";

const it = (lv: 1 | 2 | 3, q: string, options: string[], right: number, why: string, read?: string): Item => ({ lv, q, options, right, why, read });

const SKID = "A driver going 30 miles an hour sees a ball roll into the street. It takes her a second and a half to get her foot on the brake. In that time the car travels 66 feet. Then the brakes take another 45 feet to stop it. On the same street at 60, the same driver would travel 132 feet before braking, and the brakes would need about 180 more.";
const LETTER = "Hi Ms. Carter, I'm applying to the city's summer design program. The form is due May 20 and asks for one teacher letter. Would you be willing to write it? I've attached the link and a list of three things I did in your class, like the bridge project. I know it's a busy time, so thank you either way.";
const SHIFT = "Thanks for asking me. I can't close on Wednesday, because I have a chemistry final Thursday morning. I can open Saturday or take a longer shift Sunday. Would either help?";
const SAM = "Sam has a biology test Friday. On Thursday he has an energy drink at 6 p.m. and studies from 8 until 2 in the morning with his phone next to him. He rereads his notes four times. He sleeps four hours. On Friday he recognizes most of the questions but can't finish the answers.";
const MIA = "Mia has the same test. She studies for 20 minutes on Monday, Wednesday and Thursday with her phone in the kitchen. Each time she closes her notes, writes what she remembers, then checks. On Thursday she's in bed by 10. On Friday she's nervous at first, so she breathes out slowly a few times and starts with the question she knows best.";

export const HIGH_MORE: AcademyCourse[] = [
  {
    id: "stopping-power",
    school: "high",
    name: "Stopping Power",
    bucket: "science",
    line: "Why speed costs more than you think, and what a seat belt really does.",
    standards: [
      { code: "NGSS HS-PS2-1", says: "Use data to show how force, mass and a change in motion are related" },
      { code: "NGSS HS-PS2-3", says: "Design or improve something that lowers the force in a collision" },
      { code: "NGSS HS-PS3-1", says: "Calculate how the energy in a system changes" },
      { code: "CCSS HSN-Q.A.1", says: "Use units to understand problems and guide the solution" },
    ],
    lessons: [
      {
        id: "two", title: "Two distances", minutes: 6,
        ways: {
          plain: ["Stopping takes two distances. First the car keeps going while you notice and move your foot. That's reaction distance. Then the brakes do their work. That's braking distance.", "Reaction distance grows in step with speed. Double the speed and you cover double the ground before your foot lands. To get feet per second, multiply miles per hour by about 1.5. At 30, that's about 45 feet every second.", "Braking distance grows with speed squared. Double the speed, and the brakes need four times the road. Triple it, and they need nine times."],
          story: ["Malik's mom set up cones in an empty lot. At 20 miles an hour he hit the brakes at the first cone and stopped well short of the last one.", "\"Now 40,\" she said. He figured twice the speed meant twice the room, so he gave himself twice the room. He flattened the last cone and kept going.", "She paced off the skid in her work boots. \"Twice the speed, four times the skid,\" she said. \"The car doesn't care what you figured.\""],
          steps: ["Turn the speed into feet per second: miles per hour times 1.5.", "Multiply by your reaction time, about 1.5 seconds. That's reaction distance.", "Start from a braking distance you know at one speed.", "If the speed doubles, multiply the braking distance by 4. If it triples, by 9.", "Add the two distances together."],
        },
        lab: { ask: "Tap the line that shows braking distance grows faster than speed does.", lines: ["It takes her a second and a half to get her foot on the brake.", "In that time the car travels 66 feet.", "At 30, the brakes take another 45 feet to stop it.", "At 60, the brakes would need about 180 feet."], right: 3, why: "The speed doubled, from 30 to 60. The braking distance went from 45 feet to 180, which is four times as far." },
        ask: [
          { q: "At 40 miles an hour a car covers about 60 feet a second. The driver takes 1.5 seconds to react. How far does the car go before the brakes come on?", options: ["40 feet", "60 feet", "90 feet"], right: 2, why: "60 feet a second for 1.5 seconds is 90 feet." },
          { q: "Brakes stop a car in 40 feet at 25 miles an hour. About how far do they need at 50 on the same road?", options: ["80 feet", "160 feet", "400 feet"], right: 1, why: "The speed doubled, so the braking distance is four times as long: 4 × 40 = 160." },
        ],
      },
      {
        id: "energy", title: "It has to go somewhere", minutes: 6,
        ways: {
          plain: ["A moving car carries energy of motion, called kinetic energy. To stop, all of it has to go somewhere. Brakes turn it into heat.", "The amount is half the mass times the speed squared. Speed counts twice. Go from 30 to 60 and there's four times as much energy to get rid of. Go from 30 to 90 and there's nine times as much.", "Mass counts too, but only once. A truck with twice the mass of a car carries twice the energy at the same speed."],
          story: ["Halfway down the mountain, Kiara smelled something hot. At the bottom her uncle held his hand near the front wheel, not on it. \"That's your speed,\" he said. \"All of it came out right here, as heat.\"", "She asked why the hill at 60 cooked the brakes when the same hill at 30 never had. He wrote ½mv² on the lid of a parts box. \"Twice as fast, four times the heat.\"", "On the way home she shifted down and took the hill slower. The smell never came."],
          steps: ["Write it out: kinetic energy = ½ × mass × speed × speed.", "Use kilograms and meters per second. The answer comes out in joules.", "To compare two speeds, square how many times faster one is.", "To compare two masses, use the plain ratio.", "Ask where the energy goes when it stops: heat in the brakes, or bent metal."],
        },
        ask: [
          { q: "A 1,000 kilogram car moves at 10 meters per second. What's its kinetic energy?", options: ["5,000 joules", "50,000 joules", "100,000 joules"], right: 1, why: "½ × 1,000 × 10 × 10 = 50,000." },
          { q: "A car speeds up from 20 miles an hour to 60. How much kinetic energy does it have now?", options: ["9 times as much", "3 times as much", "6 times as much"], right: 0, why: "Three times the speed, and speed is squared: 3 × 3 = 9." },
        ],
      },
      {
        id: "longer", title: "Make the stop longer", minutes: 7,
        ways: {
          plain: ["In a crash the car stops fast, but you keep moving until something stops you. How hard that something pushes depends on how long your stop takes.", "Force times time equals the change in momentum, and momentum is mass times speed. Your mass and speed set the change. So if the stop takes ten times as long, the force is one tenth.", "Seat belts, airbags and crumple zones all do the same job: they stretch the stop. A belt also puts the force on your hips and ribs, which can take it, and keeps you in the seat."],
          story: ["For the egg drop, Dee wrapped his egg in tape until it was as hard as a rock. Tori hung hers in a sock inside a shoebox.", "From the third floor, Dee's cracked. Tori's swung about a hand's width inside the box before it stopped, and it came out whole.", "\"Same egg, same fall,\" said the teacher. \"Hers took longer to stop.\" Dee looked at the seat belt poster for a while."],
          steps: ["Find the momentum: mass times speed.", "Going from moving to stopped, the change is that whole amount.", "Divide by the time the stop takes. That's the average force.", "Make the time longer and divide again.", "Compare the two. A longer stop means a smaller force."],
        },
        lab: { ask: "Tap the claim that gets the physics wrong.", lines: ["A crumple zone lets the front of the car fold, so the stop takes longer.", "An airbag gives your head more time and more area to slow down.", "A stiff car that doesn't bend at all is always safer for the people inside.", "A seat belt puts the force on your hips and ribs."], right: 2, why: "If nothing bends, the stop is shorter and the force on you is bigger. Cars are built to fold at the ends and stay stiff around the people." },
        ask: [
          { q: "A 60 kilogram rider going 10 meters per second is stopped in 0.1 seconds. What's the average force?", options: ["60 newtons", "600 newtons", "6,000 newtons"], right: 2, why: "The momentum is 60 × 10 = 600. Divide by 0.1 seconds and you get 6,000." },
          { q: "The same rider is stopped in 0.5 seconds. How does the force compare?", options: ["It's five times as big", "It's one fifth as big", "It's the same"], right: 1, why: "Five times as long a stop means one fifth the force: 600 ÷ 0.5 = 1,200 newtons." },
        ],
      },
      {
        id: "glance", title: "Five seconds", minutes: 6,
        ways: {
          plain: ["Distance is speed times time. It keeps adding up whether you're looking or not.", "At 55 miles an hour a car goes about 80 feet each second. Read a text for 5 seconds and you've gone about 400 feet, longer than a football field, without seeing any of it.", "Your reaction time doesn't start until you look up, so the glance gets added on top of both distances from lesson one. The gap to the car ahead is the part you control. Pick a sign, and count three seconds between the car ahead passing it and you passing it."],
          story: ["Andre swore his glances at his phone took one second. His sister timed three of them at the kitchen table: four seconds, five, and six.", "She did the math on a napkin. \"Freeway speed is about 80 feet a second. Your shortest one is 320 feet.\"", "The next morning he put the phone in the glove box. \"It's not that I can't,\" he said. \"It's that I can count.\""],
          steps: ["Turn the speed into feet per second: miles per hour times 1.5.", "Multiply by the seconds you looked away.", "Add your normal reaction distance.", "Add the braking distance.", "Compare the total with the gap to the car ahead."],
        },
        ask: [
          { q: "At 40 miles an hour, about 60 feet a second, a driver looks at a screen for 3 seconds. How far did the car go?", options: ["60 feet", "120 feet", "180 feet"], right: 2, why: "60 feet a second for 3 seconds is 180 feet." },
          { q: "What does a three-second gap behind the car ahead give you?", options: ["Time to react and room to brake", "Nothing at low speed", "A faster trip"], right: 0, why: "Both of your stopping distances have to fit inside that gap." },
        ],
      },
    ],
    before: [
      it(1, "What is kinetic energy?", ["Energy stored in gas", "Energy of motion", "Energy from the sun"], 1, "Anything that's moving has it."),
      it(1, "Distance equals...", ["Speed times time", "Speed plus time", "Time divided by speed"], 0, "Go 50 feet a second for 2 seconds and you've gone 100 feet."),
      it(1, "What does a seat belt do in a crash?", ["Makes the car stop sooner", "Keeps the car from bending", "Keeps you in the seat and spreads out the force"], 2, "It holds you by your hips and ribs, and lets you slow down with the car."),
      it(2, "A car's speed doubles. What happens to the distance it covers while the driver reacts?", ["It doubles", "It stays the same", "It's four times as far"], 0, "Reaction distance grows in step with speed."),
      it(2, "A car's speed doubles. What happens to its kinetic energy?", ["It doubles", "It's four times as much", "It stays the same"], 1, "Speed is squared: 2 × 2 = 4."),
      it(2, "A car goes 50 feet a second. The driver takes 2 seconds to react. How far does it go before braking?", ["25 feet", "52 feet", "100 feet"], 2, "50 × 2 = 100."),
      it(3, "At 30, how far does the car travel in all before it stops?", ["66 feet", "111 feet", "45 feet"], 1, "66 feet while she reacts, plus 45 feet of braking.", SKID),
      it(3, "Brakes stop a car in 30 feet at 20 miles an hour. About how far do they need at 60?", ["90 feet", "270 feet", "180 feet"], 1, "Three times the speed means nine times the braking distance: 9 × 30 = 270."),
      it(3, "A 50 kilogram rider going 8 meters per second is stopped in 0.2 seconds. What's the average force?", ["2,000 newtons", "400 newtons", "80 newtons"], 0, "The momentum is 50 × 8 = 400. Divide by 0.2 and you get 2,000."),
    ],
    after: [
      it(1, "Brakes turn a car's motion mostly into...", ["Sound", "Heat", "Light"], 1, "That's why brakes get hot on a long hill."),
      it(1, "Reaction distance is how far the car goes...", ["After the brakes come on", "While it's parked", "Before your foot gets to the brake"], 2, "The car keeps moving while you notice and move."),
      it(1, "Which one makes a crash stop take longer?", ["A crumple zone", "A stiffer bumper", "Harder tires"], 0, "Metal that folds stretches out the stop."),
      it(2, "A car's speed triples. How much kinetic energy does it have?", ["3 times as much", "6 times as much", "9 times as much"], 2, "Speed is squared: 3 × 3 = 9."),
      it(2, "A car goes 70 feet a second. The driver takes 1.5 seconds to react. How far does it go before braking?", ["105 feet", "70 feet", "140 feet"], 0, "70 × 1.5 = 105."),
      it(2, "Two cars go the same speed. One has twice the mass. How does its kinetic energy compare?", ["It's the same", "It's twice as much", "It's four times as much"], 1, "Mass counts once. Only speed is squared."),
      it(3, "At 60, how far does the car travel in all before it stops?", ["264 feet", "180 feet", "312 feet"], 2, "132 feet while she reacts, plus 180 feet of braking.", SKID),
      it(3, "A 2,000 kilogram truck moves at 20 meters per second. What's its kinetic energy?", ["400,000 joules", "40,000 joules", "800,000 joules"], 0, "½ × 2,000 × 20 × 20 = 400,000."),
      it(3, "A belt and an airbag stop an 80 kilogram driver going 15 meters per second in 0.3 seconds. What's the average force?", ["400 newtons", "4,000 newtons", "36,000 newtons"], 1, "The momentum is 80 × 15 = 1,200. Divide by 0.3 and you get 4,000."),
    ],
  },
  {
    id: "talk-your-way-in",
    school: "high",
    name: "Talk Your Way In",
    bucket: "talk",
    line: "Answer an interview question, ask for what you need, and say no without burning a bridge.",
    standards: [
      { code: "CCSS SL.9-10.1", says: "Take part in discussions, building on what others say and making your own points clearly" },
      { code: "CCSS SL.9-10.4", says: "Present information clearly and in an order listeners can follow" },
      { code: "CCSS SL.9-10.6", says: "Fit how you speak to the situation and the task" },
      { code: "CCSS W.9-10.4", says: "Write clearly for the task, the purpose and the reader" },
    ],
    lessons: [
      {
        id: "story", title: "Answer with a story", minutes: 6,
        ways: {
          plain: ["Interviewers ask about your past to guess your future. \"Tell me about a time…\" wants one real story. It doesn't want a list of nice words about you.", "Build it in four beats: what was going on, what your part was, what you did, and how it turned out. Spend most of your time on what you did.", "No job yet? School, a team, a club, or looking after a little brother all count. One small true story beats \"I'm a hard worker.\""],
          story: ["The store manager asked Bianca about her strengths. \"I'm responsible,\" she said. He nodded and wrote nothing.", "Then he asked about a problem she'd solved. She told him about the snack stand at the home games. One night the cash box came up $20 short. She counted it again, found two bills stuck together, and left a note for the next shift.", "He wrote for a while. The call came on Thursday."],
          steps: ["Pick one real moment.", "Say what was going on, in one sentence.", "Say what your job was, in one sentence.", "Say what you did, in two or three sentences.", "Say how it ended. Use a number if you have one."],
        },
        lab: { ask: "Tap the line that does the least for this answer.", lines: ["Our team's printer broke the night before the science fair.", "I'm honestly just a really hard worker and a people person.", "I called the library, and they let us print there before school.", "We set up with ten minutes to spare."], right: 1, why: "Anybody can say it, and nobody can check it. The other three lines show it." },
        ask: [
          { q: "\"Tell me about a time you solved a problem.\" Which answer is strongest?", options: ["\"I'm a great problem solver.\"", "\"I've never really had a problem.\"", "\"At our car wash the hose broke, so I ran buckets from the gym, and we still washed 30 cars.\""], right: 2, why: "It's one real moment, it says what they did, and it ends with a number." },
          { q: "Which part of your story should get the most time?", options: ["What you did", "What was going on", "How you felt afterward"], right: 0, why: "They're hiring what you do." },
        ],
      },
      {
        id: "ask", title: "Your turn to ask", minutes: 6,
        ways: {
          plain: ["An interview goes both ways. \"Do you have any questions for us?\" is part of it, and \"no\" can sound like you don't care.", "Good questions are about the work. What does a good first month look like? Who would I learn from? When is it busiest? It's fine to ask about pay and hours. Ask about the work first.", "The best question uses something they already said. It proves you were listening, and listening is half the job in most jobs."],
          story: ["Two people interviewed at the bike shop on the same afternoon. At the end, the owner asked each of them if they had any questions.", "Theo said, \"Nope, I'm good.\" Imani said, \"You mentioned the Saturday rush. What do your best people do differently then?\"", "The owner talked for five minutes about Saturdays. By the end he was describing where she'd stand."],
          steps: ["Before you go, write three questions about the work.", "During the interview, listen for one thing you can ask more about.", "Lead with that one: \"You mentioned ___. What does that look like?\"", "Ask about hours and pay after that.", "Finish by asking what happens next, and when."],
        },
        ask: [
          { q: "Which question shows you were listening?", options: ["\"How much vacation do I get?\"", "\"You said mornings are the hard part. What makes them hard?\"", "\"Can I leave early on Fridays?\""], right: 1, why: "It picks up something they said and asks for more." },
          { q: "They ask, \"Any questions for us?\" What's the best move?", options: ["Say no, so you don't take up their time", "Ask what the company does", "Ask what a good first month looks like"], right: 2, why: "It's about the work, and it shows you're already picturing doing it well." },
        ],
      },
      {
        id: "no", title: "No, without the fire", minutes: 6,
        ways: {
          plain: ["People will ask for things you can't give: a shift during your final, a ride, your whole Saturday. A clear no is kinder than a maybe that turns into not showing up.", "It has three parts. Say no plainly. Give one true reason, and keep it short. Then offer what you can do. \"I can't Friday, I have a final. I can take Sunday.\"", "You don't owe a long apology or a made-up excuse. An excuse gives them something to argue with. And if what they're asking is unsafe or against the law, you can just say no, and then tell an adult you trust."],
          story: ["Rico's manager asked him to stay until midnight on a school night, for the third time that month. The last two times he'd said \"maybe.\" Once he stayed and slept through first period. Once he didn't show, and got written up.", "This time he took a breath. \"I can't stay past nine on school nights. I can come in early Saturday.\"", "The manager looked at the schedule. \"Okay. Saturday at eight.\" That was the whole conversation."],
          steps: ["Say the no first: \"I can't.\"", "Give one true reason, in a few words.", "Offer something you can do.", "Stop talking. Let them answer.", "If they push, say the same thing again, calmly."],
        },
        lab: { ask: "Tap the part of this reply that will cause trouble later.", lines: ["Thanks for thinking of me.", "I can't work Sunday. It's my grandmother's birthday.", "Well, maybe I could sneak out early. I'll try.", "I'm free Monday and Tuesday after school."], right: 2, why: "It turns a clear no into a maybe. Now they're counting on you, and somebody gets let down." },
        ask: [
          { q: "Your boss asks you to cover Thursday. You have a game. Which reply works best?", options: ["\"I can't Thursday, I have a game. I can do Friday after four.\"", "\"Um, maybe. I'll see.\"", "\"Why do you always ask me?\""], right: 0, why: "It's a plain no, one reason, and an offer." },
          { q: "Why skip the made-up excuse?", options: ["Bosses like long stories", "It gives them something to argue with, and it can come apart later", "You're never allowed to say no at work"], right: 1, why: "A true, short reason holds up. A story has to be remembered." },
        ],
      },
      {
        id: "favor", title: "Ask for it", minutes: 7,
        ways: {
          plain: ["When you need something from somebody, make it easy to say yes. Ask early. Ask for one clear thing. Hand over everything they'll need.", "A teacher writing you a letter needs the deadline, where it goes, and two or three things you did in their class. Two weeks' notice is the least you should give. A month is better.", "Asking for more hours or a raise works like any argument. Bring what you've taken on and how long you've been there. Ask, then stop talking. If the answer is no, ask what would get you to yes."],
          story: ["Dana asked her English teacher for a letter three days before the deadline. The teacher was sorry, and she said no. There wasn't time to write a good one.", "For the next program, Dana went to Mr. Okafor a month ahead. She brought one page: the due date, the link, and three things she'd done in his class.", "He wrote it that week. He mentioned the robot project by name."],
          steps: ["Decide on the one thing you're asking for.", "Ask as early as you can.", "Give the deadline and where it goes.", "Add two or three facts they can use.", "Say thanks, whatever the answer is."],
        },
        ask: [
          { q: "You need a recommendation letter by May 1. When do you ask?", options: ["April 29", "Early April, with the deadline and the details", "May 2, with an apology"], right: 1, why: "A month ahead, with what they need in hand, gets you a better letter." },
          { q: "Your manager says no to more hours. What's a strong next line?", options: ["\"That's unfair.\"", "\"Okay,\" and never bring it up again", "\"What would you need to see from me to get there?\""], right: 2, why: "It turns a no into a list you can work on." },
        ],
      },
    ],
    before: [
      it(1, "In an interview, what does \"Tell me about a time…\" want?", ["One real story", "A list of your good points", "A joke"], 0, "They want to hear what you actually did."),
      it(1, "\"Do you have any questions for us?\" What's the weakest answer?", ["\"Who would I learn from?\"", "\"No.\"", "\"When is it busiest?\""], 1, "It can sound like you don't care about the job."),
      it(1, "You can't do what somebody is asking. What's kindest?", ["Say maybe, then don't show up", "Don't answer", "A clear no"], 2, "They can plan around a no. They can't plan around a maybe."),
      it(2, "Which answer shows it, where the others only say it?", ["\"I'm very organized.\"", "\"I made the schedule for our fundraiser, and all 12 shifts got filled.\"", "\"People say I'm reliable.\""], 1, "It's a thing that happened, with a number."),
      it(2, "Which reply has a no, a reason and an offer?", ["\"I can't Saturday, I have a tournament. I can work Sunday.\"", "\"I guess I could try.\"", "\"No.\""], 0, "All three parts are there, in two short sentences."),
      it(2, "You need a teacher to write you a letter. What helps them most?", ["Asking in the hallway the day before", "Telling them it's urgent", "The deadline, where it goes, and what you did in their class"], 2, "It's everything they need to write a good one."),
      it(3, "What does this message do well?", ["It gives the deadline and attaches what she needs", "It's very long", "It tells her she has to say yes"], 0, "The date, the link and the list are all there.", LETTER),
      it(3, "Which line makes it easier for the teacher to say yes or no?", ["\"I'm applying to the city's summer design program.\"", "\"Thank you either way.\"", "\"Hi Ms. Carter\""], 1, "It takes the pressure off, and that makes people more willing to help.", LETTER),
      it(3, "An interviewer says weekends are slow. Which question builds on that?", ["\"Do I get weekends off?\"", "\"What's the dress code?\"", "\"What do people work on when the weekend is slow?\""], 2, "It uses what they said and asks about the work."),
    ],
    after: [
      it(1, "What are the four beats of a good interview story?", ["Who, what, when, where", "What was going on, your part, what you did, how it ended", "Hello, thanks, sorry, goodbye"], 1, "And most of the time goes to what you did."),
      it(1, "What kind of question is best to ask an interviewer first?", ["One about the work", "One about days off", "One about their weekend"], 0, "Pay and hours are fine to ask about. Lead with the work."),
      it(1, "How much notice should you give a teacher for a letter?", ["A day", "An hour", "Two weeks at the very least"], 2, "A month is better."),
      it(2, "Which line belongs in an interview story?", ["\"I'm a natural leader.\"", "\"Everybody likes me.\"", "\"Two people quit the week of the show, so I learned both parts.\""], 2, "It's something you did that somebody could picture."),
      it(2, "Which sentence in the reply offers what the writer can do?", ["\"I can open Saturday or take a longer shift Sunday.\"", "\"Thanks for asking me.\"", "\"I can't close on Wednesday.\""], 0, "A no lands better with an offer next to it.", SHIFT),
      it(2, "A friend's boss asks them to work without clocking in. What should they do?", ["Do it, to be a team player", "Say no, and tell an adult they trust", "Do it just this once"], 1, "You get paid for the hours you work. When it's against the rules, no is enough."),
      it(3, "What reason does the writer give?", ["They're tired", "They don't like closing", "A chemistry final the next morning"], 2, "It's one true reason, in a few words.", SHIFT),
      it(3, "You've asked for a raise and laid out what you've taken on. What do you do next?", ["Stop talking and let them answer", "Keep talking so there's no silence", "Take it back"], 0, "The quiet feels long. It's their turn."),
      it(3, "An interviewer mentions that new hires train for two weeks. Which question builds on that?", ["\"Is there free parking?\"", "\"What do the people who do best in training have in common?\"", "\"Can I skip the training?\""], 1, "It picks up their words and shows you plan to do it well."),
    ],
  },
  {
    id: "run-your-brain",
    school: "high",
    name: "Run Your Own Brain",
    bucket: "mind",
    line: "What stress is for, why sleep is homework, and how to study less and remember more.",
    standards: [
      { code: "NHES 1", says: "Understand the ideas behind staying healthy, like sleep and stress" },
      { code: "NHES 5", says: "Use decision-making skills to look after your health" },
      { code: "NHES 6", says: "Set a goal and make a plan to reach it" },
      { code: "NHES 7", says: "Practice habits that protect your health" },
    ],
    lessons: [
      {
        id: "alarm", title: "Stress is an alarm", minutes: 6,
        ways: {
          plain: ["Stress is your body's alarm. Your heart speeds up, your breathing gets shallow and your muscles tighten, so you're ready to act. A little of it before a test or a game can sharpen you.", "The alarm can't tell a real danger from a deadline. It goes off the same way for both, and it can stay on after the reason is gone.", "You can turn it down from the body side. Breathe out longer than you breathe in, a few times. Move for a few minutes. Then name the smallest next step, and do only that. If the alarm stays on for weeks, or things feel hopeless, that's bigger than a breathing trick. Tell an adult you trust, or call or text 988."],
          story: ["Ten minutes before her presentation, Nadia's hands were shaking. She showed her coach. \"I can't do this.\"", "\"That's your body getting ready,\" the coach said. \"It doesn't know it's only a slideshow. Breathe out slowly. Count to six.\" Nadia did it five times. Her hands still shook a little, but her chest let go.", "\"Now just say your first sentence,\" the coach said. \"Only that one.\" Nadia said it. The second one came by itself."],
          steps: ["Notice where you feel it: chest, stomach, hands.", "Name it. \"This is stress. It's an alarm.\"", "Breathe in for 4 and out for 6, five times.", "Pick the smallest next step, and do only that.", "If it lasts for weeks, tell an adult you trust."],
        },
        ask: [
          { q: "Your heart pounds before a tryout. What's going on?", options: ["It means you'll fail", "Your body is getting ready to act", "You're getting sick"], right: 1, why: "It's the alarm doing its job. A little of it can help you." },
          { q: "Which kind of breath helps turn the alarm down?", options: ["Out longer than in", "Short and fast", "Holding it as long as you can"], right: 0, why: "A long, slow breath out tells your body it can settle." },
        ],
      },
      {
        id: "sleep", title: "Sleep is homework", minutes: 6,
        ways: {
          plain: ["Teens need 8 to 10 hours of sleep a night. Most get less on school nights.", "While you sleep, your brain goes back over the day and stores what you learned. Cut the sleep after you study, and you lose part of the studying.", "Three things push sleep later: bright screens late at night, caffeine, and a schedule that jumps around. Caffeine lasts. About half of it is still in you five hours later, so an energy drink at 5 is still working at 10."],
          story: ["Chris stayed up all night before the history test. He read chapter 9 four times, the last time at three in the morning. At nine he couldn't find any of it.", "Lila had studied for an hour and slept for eight. She wasn't smarter than him. She told him so.", "For the next test, Chris stopped at 10:30 and went to bed. It wasn't magic, and he got a B. But what he'd read was still there in the morning."],
          steps: ["Count back 9 hours from when you have to get up. That's your target.", "Set an alarm for 30 minutes before it, to wind down.", "Dim the screens, and put your phone across the room.", "No caffeine after lunch.", "Get up at close to the same time on weekends."],
        },
        lab: { ask: "Tap the habit that will cost this student the most sleep.", lines: ["Phone charges across the room.", "Energy drink at 7 p.m. to get through homework.", "Up at 6:30 on school days, and by 8 on weekends.", "Lights low at 9:45."], right: 1, why: "About half the caffeine is still in them at midnight. The other three all help." },
        ask: [
          { q: "You get up at 6:30 and want 9 hours of sleep. When do you need to be asleep?", options: ["9:30 at night", "11:30 at night", "12:30 in the morning"], right: 0, why: "Count back 9 hours from 6:30 and you land on 9:30." },
          { q: "You have a big coffee at 5 in the afternoon. About how much of the caffeine is still in you at 10?", options: ["None of it", "All of it", "About half"], right: 2, why: "Caffeine takes around five hours to drop by half." },
        ],
      },
      {
        id: "one", title: "One thing at a time", minutes: 6,
        ways: {
          plain: ["Your brain doesn't do two thinking jobs at once. It switches between them, and every switch costs time and adds mistakes. It feels like doing both. It's really stopping and restarting.", "Even a buzz you don't answer pulls at your attention. The easy fix is distance: phone on silent, in another room.", "Work in blocks. Twenty-five minutes on one thing and then five minutes off is a good place to start. When a stray thought shows up, write it on paper, and it will stop knocking."],
          story: ["Jay did math with the group chat open. Two hours in, he'd finished ten problems and couldn't say where the time went.", "His sister made him a bet. Phone in the kitchen, timer set for 25 minutes, one page of problems.", "He did eight before the timer rang. \"It's the same brain,\" she said. \"You just stopped restarting it.\""],
          steps: ["Pick one task, and write it down.", "Put your phone on silent, in another room.", "Set a timer for 25 minutes.", "Stray thought? Write it on paper and go back.", "Take 5 minutes off, away from the screen. Then go again."],
        },
        ask: [
          { q: "What really happens when you do homework and a chat at the same time?", options: ["Your brain does both at full speed", "Your brain switches back and forth, and each switch costs time", "The homework gets easier"], right: 1, why: "It's switching. Every switch means finding your place again." },
          { q: "A thought about tomorrow's game keeps popping up while you study. What's the best move?", options: ["Text a friend about it right now", "Give up for the night", "Write it on paper and go back to work"], right: 2, why: "Once it's on paper, your brain can let go of it." },
        ],
      },
      {
        id: "recall", title: "Study less, remember more", minutes: 7,
        ways: {
          plain: ["Reading your notes again feels good because the words look familiar. Familiar isn't the same as known.", "What works better is pulling it back out of your head. Close the book and write down what you remember, or quiz yourself. It feels harder, and that's the part doing the work.", "Then spread it out. Four 15-minute sessions over a week beat one hour the night before. Every time you almost forget something and pull it back, it sticks longer."],
          story: ["Ana read her highlighted notes for two hours on Thursday night. Her cousin Bea had made twelve question cards on Monday and quizzed herself for fifteen minutes on Monday, Wednesday and Thursday.", "On the test, Ana recognized every question. She couldn't finish the answers. Bea could.", "For the next unit, Ana borrowed the cards. She hated how hard the first round felt. She kept going anyway."],
          steps: ["Read the section once.", "Close it. Write or say everything you remember.", "Open it, and check what you missed.", "Turn the ones you missed into questions.", "Quiz yourself again in two days, and then four days after that."],
        },
        lab: { ask: "Tap the study habit that only feels like learning.", lines: ["I closed my notes and wrote down what I could remember.", "I read the chapter three times with a highlighter.", "I quizzed myself again two days later.", "I turned the ones I missed into new questions."], right: 1, why: "Reading it again makes the words look familiar. It doesn't make you practice getting them back." },
        ask: [
          { q: "Which study move builds the strongest memory?", options: ["Quizzing yourself with the book closed", "Reading the chapter again", "Highlighting more of it"], right: 0, why: "Pulling it out of your head is the practice the test will ask for." },
          { q: "You have one hour to study for a test next Friday. What's the best plan?", options: ["All 60 minutes on Thursday night", "15 minutes on four different days", "60 minutes today, and then nothing"], right: 1, why: "Spread out, each session has to pull it back, and that makes it stick." },
        ],
      },
    ],
    before: [
      it(1, "What is stress?", ["A sign you're weak", "Your body's alarm, getting you ready to act", "Something only adults get"], 1, "Everybody has the alarm. It's there to help."),
      it(1, "About how much sleep do teens need each night?", ["8 to 10 hours", "5 to 6 hours", "12 to 14 hours"], 0, "Most teens get less than that on school nights."),
      it(1, "Which one is a way to quiz yourself?", ["Reading your notes again", "Highlighting", "Closing the book and writing what you remember"], 2, "You have to pull it out of your own head."),
      it(2, "You feel your chest get tight before a test. What helps first?", ["Checking your phone", "Breathing out slowly a few times", "Deciding you're going to fail"], 1, "It turns the alarm down from the body side."),
      it(2, "You have to be up at 7 and want 9 hours of sleep. When do you need to be asleep?", ["10 at night", "11 at night", "Midnight"], 0, "Count back 9 hours from 7."),
      it(2, "Why does homework take longer with a chat open?", ["The chat makes math harder", "Your phone uses up the wifi", "Your brain keeps switching, and has to find its place each time"], 2, "Each switch costs time."),
      it(3, "Which change would help Sam the most?", ["Studying until 4 instead of 2", "Shorter sessions spread over the week, and a full night's sleep", "A second energy drink"], 1, "He'd practice more than once, and sleep would store it.", SAM),
      it(3, "Why can Sam recognize the questions but not answer them?", ["Reading it again made it familiar, but he never practiced getting it back", "The test was unfair", "He studied the wrong class"], 0, "Familiar isn't the same as known.", SAM),
      it(3, "A big energy drink at 6 in the evening. About how much of the caffeine is left at 11?", ["None of it", "All of it", "About half"], 2, "It takes around five hours to drop by half.", SAM),
    ],
    after: [
      it(1, "A little stress before a game can...", ["Sharpen you", "Only hurt you", "Make you sick every time"], 0, "The alarm gets your body ready."),
      it(1, "What does your brain do with the day while you sleep?", ["Nothing", "Erases it", "Goes back over it and stores what you learned"], 2, "That's why sleep after studying matters."),
      it(1, "What's the easy fix for a phone that keeps pulling at you?", ["Turn it face down", "Put it in another room, on silent", "Hold it in your hand"], 1, "Distance does the work for you."),
      it(2, "Which plan uses the same hour best?", ["60 minutes the night before", "60 minutes a month before", "15 minutes on four different days"], 2, "Spacing it out makes you pull it back more than once."),
      it(2, "The stress hasn't let up for three weeks, and nothing feels worth doing. What's the right move?", ["Tell an adult you trust, or call or text 988", "Breathe harder", "Wait and say nothing"], 0, "That's bigger than a breathing trick, and people can help."),
      it(2, "What's a good first work block?", ["Three hours with no break", "25 minutes on one thing, then 5 minutes off", "5 minutes on, 25 minutes off"], 1, "It's short enough to start and long enough to get somewhere."),
      it(3, "Which of Mia's habits is quizzing herself?", ["She's in bed by 10", "Her phone is in the kitchen", "She closes her notes and writes what she remembers"], 2, "She has to pull it out of her own head, then check.", MIA),
      it(3, "What does Mia do about being nervous on Friday?", ["She breathes out slowly and starts with a question she knows", "She leaves the room", "She skips the hard ones for good"], 0, "She turns the alarm down, then takes the smallest next step.", MIA),
      it(3, "Mia studied for one hour in all. Sam studied for six. Why might Mia do better?", ["She's smarter", "She spread it out, quizzed herself and slept", "Her test is easier"], 1, "How you study and whether you sleep can matter more than the hours.", MIA),
    ],
  },
];
