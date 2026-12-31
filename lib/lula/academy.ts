// LULA's own courses. Each lesson is written three ways, and the kid picks.
// Each course opens and closes with a check that gets harder when you're right
// and easier when you're not, from two separate sets of questions.
//
// Standards are "aligned to", our own mapping. An educator should review it.

import { HIGH } from "./academy-high";
import { HIGH_910 } from "./academy-high-910";
import { HIGH_MORE } from "./academy-high-more";
import type { BucketId } from "./buckets";
import type { School } from "./school";

export type Way = "plain" | "story" | "steps";
export const WAYS: { id: Way; name: string; line: string }[] = [
  { id: "plain", name: "Straight up", line: "Short and direct" },
  { id: "story", name: "As a story", line: "Somebody works it out" },
  { id: "steps", name: "Step by step", line: "One move at a time" },
];
export interface Ask {
  q: string;
  options: string[];
  right: number;
  why: string;
}
export interface Item extends Ask {
  lv: 1 | 2 | 3;
  read?: string;
}
export interface Evidence {
  ask: string;
  lines: string[];
  right: number;
  why: string;
}
export interface AcademyLesson {
  id: string;
  title: string;
  minutes: number;
  ways: Record<Way, string[]>;
  lab?: "sorter" | "grid" | "rules" | "maker" | Evidence;
  ask: Ask[];
}
export interface AcademyCourse {
  id: string;
  school: School;
  name: string;
  bucket: BucketId;
  line: string;
  opens?: string;
  standards: { code: string; says: string }[];
  lessons: AcademyLesson[];
  before: Item[];
  after: Item[];
}
const it = (lv: 1 | 2 | 3, q: string, options: string[], right: number, why: string, read?: string): Item => ({ lv, q, options, right, why, read });

const WELLS = "The Center's first well ran dry in a month. The second lasted a year. Before digging a third, Amara stopped the crew and walked the valley with a notebook. She marked every place where plants stayed green after the dry season. Most of her marks fell in one long curve. \"That's not luck,\" she said. \"That's a river we can't see.\"";
const BIKES = "Our school should add a bike rack by the back gate. Last month, 31 students said they would ride if they had a safe place to lock up. Right now, eight bikes get chained to one fence, and two have been stolen. A rack costs less than one week of bus fuel. Bikes are also just cooler than buses.";
const BATS = "Bats have a bad reputation, but farmers love them. A single small bat can eat hundreds of insects in an hour. Many of those insects would have eaten corn, cotton or rice. Some bats also spread seeds and pollinate flowers, including the plants that give us agave. Where bats disappear, farmers often have to spray more.";
const LIB = "The library's new night hours are a hit. On Mondays, the reading room used to be empty by five. Now every table is taken until nine. Some people come for the quiet. Others come because the heat works. One man told the librarian he hadn't finished a book in ten years, and he had just finished three.";

const MIDDLE: Omit<AcademyCourse, "school">[] = [
  {
    id: "ai-learning",
    name: "Teach a Machine",
    bucket: "science",
    line: "What AI really does, why it messes up, and how to use it without letting it think for you.",
    standards: [
      { code: "CSTA 2-DA-09", says: "Refine computational models based on the data they generate" },
      { code: "CSTA 2-IC-21", says: "Discuss bias and accessibility in the design of technology" },
      { code: "CCSS 6.RP.A.3c", says: "Find a percent of a quantity" },
      { code: "CCSS RI.6.8", says: "Trace and evaluate an argument, and tell supported claims from unsupported ones" },
    ],
    lessons: [
      {
        id: "patterns", title: "It finds patterns", minutes: 5,
        ways: {
          plain: ["Most programs follow rules a person wrote: if this happens, do that.", "AI is different. People show it a lot of examples, and it finds patterns in them. Then it uses those patterns to make a guess about something new.", "Guess is the right word. It doesn't know things the way you do. It works out what's likely."],
          story: ["Amara runs the mail room at the Center. Every day she sorts 400 packages by hand. She could write a rule, like \"if it's heavy, it goes to the Foundry\". But light things go there too.", "So she tries something else. She shows a computer 1,000 packages she already sorted, with the right answer for each. It starts to notice: these labels, this size, this sender usually mean Foundry.", "On Monday it gets a package it has never seen and says, \"Foundry, 92% sure.\" It's right. It isn't magic. It's 1,000 of Amara's decisions, turned into a pattern."],
          steps: ["Collect examples. A thousand photos, songs or sentences.", "Label them, so each one comes with a right answer.", "Let the computer look for patterns that match the labels.", "Give it something new. It makes a guess from the patterns.", "Check the guess. If it's wrong a lot, go back to step one."],
        },
        ask: [
          { q: "What makes AI different from a regular program?", options: ["It learns patterns from examples", "It runs on a bigger screen", "It never makes mistakes"], right: 0, why: "A person writes the rules for a regular program. AI finds patterns in examples." },
          { q: "An app says \"92% sure\". What does that tell you?", options: ["It's definitely right", "It's a strong guess that could still be wrong", "It only works 92 times"], right: 1, why: "About 8 times in 100, a guess like that would be wrong." },
        ],
      },
      {
        id: "examples", title: "You are the teacher", minutes: 8,
        ways: {
          plain: ["The examples you teach with are called training data. A model can only learn what's in them.", "If you only show it shiny crystals, it'll think everything shiny is a crystal. Good training data has lots of different examples, including the tricky ones.", "Next, you'll teach a sorter yourself. Try to beat it by picking better examples."],
          story: ["Kofi taught a camera to spot crystals. He was proud of it. On day one it called his grandmother's teapot a crystal.", "He looked back at his examples. Every crystal he'd shown it was shiny. Every rock was dull. So the camera learned \"shiny means crystal\", which isn't what he meant at all.", "He added dull crystals and shiny rocks. The teapot has been safe ever since."],
          steps: ["Pick your examples. Don't just grab the easy ones.", "Make sure both kinds are there, in about equal numbers.", "Add the weird ones: shiny rocks, dull crystals.", "Train it, then test it on things it hasn't seen.", "Look at what it got wrong. That tells you what to add next."],
        },
        lab: "sorter",
        ask: [
          { q: "Your model gets shiny rocks wrong. What helps the most?", options: ["Show it more shiny rocks, labeled right", "Show it more of what it already gets right", "Use a faster computer"], right: 0, why: "It needs examples of the thing it's confused about." },
          { q: "Why test on things it hasn't seen?", options: ["To save time", "Because it could have just memorized the examples", "To confuse it"], right: 1, why: "Doing well on examples you've seen doesn't prove you learned the pattern." },
        ],
      },
      {
        id: "wrong", title: "Wrong, but confident", minutes: 6,
        ways: {
          plain: ["AI can be wrong and still sound sure. Chatbots write what's likely to come next, and a likely sentence isn't always a true one.", "It can also be unfair. If the examples leave people out, it works worse for those people. That's called bias in the data.", "So ask two questions. How would I check this? And who was left out of the examples?"],
          story: ["Nia asked a chatbot for three books about the woman who designed the Center's bridge. It gave her three titles, with page counts. They sounded great.", "The librarian looked for a long time. None of them existed. The chatbot had written what a book list usually looks like.", "Nia still uses it. She just has a rule now: anything with a name, a number or a date gets looked up somewhere else."],
          steps: ["Read the answer once for what it says.", "Circle every name, number and date.", "Look those up somewhere a person is responsible for, like a library, a textbook or an official site.", "Ask who might be missing from the examples it learned from.", "Then decide how much to trust it."],
        },
        ask: [
          { q: "A chatbot gives you a quote for your report. What do you do?", options: ["Use it. It sounded sure", "Find the quote in a real source first", "Ask it if it's sure"], right: 1, why: "It can sound just as sure about something it made up." },
          { q: "A face-unlock tool was tested on 200 people. It worked for 98% of one group and 74% of another. What's the likely problem?", options: ["The second group did it wrong", "The examples didn't include enough of the second group", "98% is too high"], right: 1, why: "A gap like that usually starts with who was in the training data." },
        ],
      },
      {
        id: "with-it", title: "Think first", minutes: 5,
        ways: {
          plain: ["If AI does the thinking, you don't get the practice. Like watching somebody else lift the weights.", "Use it like a coach. Try first. Ask for a hint, not the answer. Ask it to quiz you. Then explain the idea back in your own words.", "And keep private things private: your full name, your school, your address, photos, other people's business. Follow your school's rules about when AI is allowed."],
          story: ["Two friends had the same math homework. Malik pasted it into a chatbot and was done in four minutes. Tasha got stuck on number three, and asked the same chatbot for one hint.", "On Friday they had a quiz with no computers. Malik stared at number three. Tasha had already been stuck there, and she'd already gotten out.", "Same tool. One of them used it to get done. One used it to get better."],
          steps: ["Try it yourself for five minutes.", "Write down exactly where you got stuck.", "Ask for a hint about that one spot.", "Finish it without help.", "Say the idea out loud in your own words. If you can't, go back to step two."],
        },
        ask: [
          { q: "Which question helps you learn the most?", options: ["\"Write my essay about bats\"", "\"What's the answer to number 3?\"", "\"I got stuck here. Can I get one hint?\""], right: 2, why: "You still do the thinking, and you get unstuck." },
          { q: "What should you never put in a chatbot?", options: ["A math question", "Your address and school", "A recipe"], right: 1, why: "Once private information is out, you can't take it back." },
        ],
      },
    ],
    before: [
      it(1, "What does AI learn from?", ["Examples", "Batteries", "Luck"], 0, "It finds patterns in examples."),
      it(1, "Can AI be wrong?", ["No, it's a computer", "Yes", "Only on phones"], 1, "It makes guesses, and guesses can miss."),
      it(1, "Which is private?", ["Your favorite color", "Your home address", "The weather"], 1, "Your address can lead someone to you."),
      it(2, "A model saw 100 cat photos and 2 dog photos. What will it probably do?", ["Call too many things cats", "Be great at dogs", "Refuse to answer"], 0, "It hardly knows what a dog looks like."),
      it(2, "A sorter got 45 out of 60 right. What percent is that?", ["45%", "60%", "75%"], 2, "45 ÷ 60 = 0.75."),
      it(2, "Why check a chatbot's answer somewhere else?", ["It writes what's likely, which may not be true", "It's always joking", "Checking makes it faster"], 0, "Likely and true aren't the same."),
      it(3, "A model is 95% right on its training examples and 60% right on new ones. What happened?", ["It memorized instead of learning the pattern", "It needs a new screen", "The new ones were labeled twice"], 0, "It did well only on what it had already seen."),
      it(3, "Which claim is backed up?", ["\"Everyone knows this app is the smartest\"", "\"In a test of 500 photos, it got 460 right\"", "\"It feels accurate\""], 1, "It gives a test and a number you could check."),
      it(3, "A voice app works for 96 of 100 adults and 61 of 100 kids. What's the best first fix?", ["Tell kids to talk louder", "Add many more kids' voices to the training data", "Remove the test"], 1, "The gap points to who was missing from the examples."),
    ],
    after: [
      it(1, "Before AI can guess, people have to give it...", ["Examples", "A name", "A desk"], 0, "No examples, no patterns."),
      it(1, "A chatbot sounds very sure. That means it's...", ["Right", "Maybe right, maybe not", "Broken"], 1, "Sounding sure isn't proof."),
      it(1, "Best way to use AI on homework?", ["Copy the answer", "Try first, then ask for a hint", "Have it do every other one"], 1, "You get the practice and the help."),
      it(2, "A plant spotter only saw photos taken in summer. When will it struggle?", ["Winter", "Summer", "Never"], 0, "Plants look different in winter, and it hasn't seen that."),
      it(2, "A sorter got 34 out of 40 right. What percent is that?", ["34%", "85%", "74%"], 1, "34 ÷ 40 = 0.85."),
      it(2, "Which should you look up before using?", ["A joke", "A date in history", "A made-up story"], 1, "Names, numbers and dates are where made-up answers hide."),
      it(3, "You add 50 new examples, and it still fails on shiny rocks. What should you check first?", ["Whether any of the 50 were shiny rocks", "The color of the computer", "How loud the room is"], 0, "More examples only help if they cover what it gets wrong."),
      it(3, "Which claim is NOT backed up?", ["\"It matched doctors on 180 of 200 scans\"", "\"It's better because it's newer\"", "\"Errors fell from 12% to 7% after new data\""], 1, "New doesn't prove better. The other two give results."),
      it(3, "Model A: 90 of 100 right. Model B: 172 of 200 right. Which has the higher rate?", ["Model A, 90%", "Model B, 172", "They tie"], 0, "172 ÷ 200 is 86%. A's 90% is higher."),
    ],
  },
  {
    id: "make-game",
    name: "Make a Game",
    bucket: "math",
    line: "Goals, grids, rules and testing. Pass it and you can send your own game to the arcade.",
    opens: "Sending games to the arcade",
    standards: [
      { code: "CSTA 2-AP-11", says: "Create clearly named variables that store values" },
      { code: "CSTA 2-AP-12", says: "Design programs that combine control structures, like compound conditionals" },
      { code: "CSTA 2-AP-17", says: "Systematically test and refine programs" },
      { code: "CCSS 6.NS.C.8", says: "Graph points in all four quadrants to solve problems" },
      { code: "CCSS 6.EE.B.8", says: "Write an inequality, x > c or x < c, for a real condition" },
    ],
    lessons: [
      {
        id: "loop", title: "What makes it a game", minutes: 5,
        ways: {
          plain: ["Every game has a goal, some rules, and feedback that tells you how you're doing.", "Take one away and it falls apart. No goal: you wander. No rules: you win right away. No feedback: you can't tell if you're getting better.", "The fun is in the middle. Too easy is boring. Too hard is annoying. Good designers keep adjusting until it feels just hard enough."],
          story: ["Dre made a maze. His cousin finished it in four seconds and handed the tablet back.", "So he filled it with spikes. She quit on the second jump. \"It's not hard,\" she said. \"It's just mean.\"", "The third time, he put one spike near the start, where she could learn what it did. Two in the middle. A tricky one right before the flag. She played it nine times and asked for another level."],
          steps: ["Write the goal in one sentence.", "Pick one thing that gets in the way.", "Decide what the player sees or hears when they do well.", "Teach it at the start, where a mistake doesn't cost much.", "Make it harder a little at a time."],
        },
        ask: [
          { q: "A player keeps losing and can't tell why. What's missing?", options: ["Feedback", "Music", "A longer level"], right: 0, why: "Feedback tells you what happened, so you can change what you do." },
          { q: "Where should a brand-new danger show up first?", options: ["Right before the goal", "Early, where it's easy to recover", "Nowhere"], right: 1, why: "Let people learn it before it counts." },
        ],
      },
      {
        id: "grid", title: "Everything has an address", minutes: 7,
        ways: {
          plain: ["A game needs to know where everything is. It uses two numbers: x for left and right, y for up and down.", "Start at (0, 0), the origin. (3, 2) means 3 right and 2 up. (−3, −2) means 3 left and 2 down.", "To move something, you change a number. Going right is adding to x."],
          story: ["The Center's delivery drone kept dropping lunch in the lake. Its map said the school was at (4, −3). The kid who typed it in had put (−4, 3).", "Same digits, opposite corner. Left instead of right, up instead of down.", "Now there's a sign over the desk: x first, then y, and check your minus signs."],
          steps: ["Find the origin, (0, 0).", "Read x first. Plus means right, minus means left.", "Then read y. Plus means up, minus means down.", "Put your finger there.", "To move 2 left, take 2 away from x. Leave y alone."],
        },
        lab: "grid",
        ask: [
          { q: "A robot is at (2, −1). It moves 5 left. Where is it?", options: ["(−3, −1)", "(7, −1)", "(2, −6)"], right: 0, why: "Left changes x: 2 − 5 = −3. y stays the same." },
          { q: "Which point is left of the origin and above it?", options: ["(4, 2)", "(−4, 2)", "(−4, −2)"], right: 1, why: "Left means x is negative. Above means y is positive." },
        ],
      },
      {
        id: "rules", title: "When this, then that", minutes: 7,
        ways: {
          plain: ["Games run on rules like: when you have 5 gems, open the doors. Programmers call that a conditional.", "The number of gems is a variable: a named box that holds a value that can change.", "Rules use inequalities. \"At least 5 gems\" is gems ≥ 5. If you write gems > 5 by accident, the player needs 6."],
          story: ["Imani's door was supposed to open at 10 gems. There were exactly 10 gems in the level. Nobody could open it.", "She read her rule out loud: \"When gems are more than 10.\" More than 10. There was no eleventh gem.", "One tiny sign, and the whole level was impossible. She changed > to ≥, and the door opened."],
          steps: ["Name the thing you're watching, like gems.", "Decide the exact number that matters.", "Choose the sign. At least means ≥. More than means >.", "Say what happens.", "Test the number right below it, and the number itself."],
        },
        lab: "rules",
        ask: [
          { q: "The bonus starts \"when you have at least 8 gems\". Which is right?", options: ["gems > 8", "gems ≥ 8", "gems < 8"], right: 1, why: "At least 8 includes 8." },
          { q: "In \"when gems ≥ 5, open the doors\", which part is the variable?", options: ["gems", "5", "open the doors"], right: 0, why: "It's the value that changes while you play." },
        ],
      },
      {
        id: "test", title: "Break it on purpose", minutes: 10,
        ways: {
          plain: ["Nobody gets a game right the first time. Testing is how it gets good.", "Beat it yourself. Then watch somebody else play and don't say a word. Where they get stuck is where your game needs work.", "Change one thing at a time. If you change five and it's better, you won't know why."],
          story: ["Leo watched his sister play his game. She walked straight past the key, three times. He wanted to yell \"it's right there!\"", "He didn't. He wrote it down. Then he moved the key two blocks closer and put gems in a trail that led to it.", "She found it on the first try. She thought she'd gotten better. He knew the level had."],
          steps: ["Beat every level yourself.", "Try to break it: skip things, go backward, stand still.", "Watch one other person play. Stay quiet.", "Write down the first place they got stuck.", "Change one thing and test again."],
        },
        lab: "maker",
        ask: [
          { q: "Why change only one thing at a time?", options: ["So you know what made the difference", "Because it's slower", "The computer can only do one"], right: 0, why: "It's a fair test, like in science." },
          { q: "Your tester is stuck. What do you do?", options: ["Tell them the answer", "Watch, and write down where", "Take the game back"], right: 1, why: "You won't be there when other people play it." },
        ],
      },
    ],
    before: [
      it(1, "What tells a player how they're doing?", ["Feedback", "The title", "The battery"], 0, "Points, sounds and hearts are all feedback."),
      it(1, "In (6, 2), which number is x?", ["6", "2", "Both"], 0, "x comes first."),
      it(1, "What does \"when you touch a spike, lose a heart\" describe?", ["A rule", "A picture", "A level"], 0, "It says what happens, and when."),
      it(2, "A robot at (−1, 4) moves 3 right. Where is it?", ["(2, 4)", "(−4, 4)", "(−1, 7)"], 0, "−1 + 3 = 2."),
      it(2, "\"More than 6 gems\" is written...", ["gems > 6", "gems ≥ 6", "gems = 6"], 0, "More than 6 doesn't include 6."),
      it(2, "You change speed, color and jump all at once, and players like it. What's the problem?", ["You don't know which change helped", "Nothing can change twice", "Players don't notice color"], 0, "One change at a time makes a fair test."),
      it(3, "How far apart are (−3, 2) and (5, 2)?", ["2", "8", "3"], 1, "From −3 to 5 is 8 steps."),
      it(3, "The door opens when gems ≥ 4 AND you have the key. You have 6 gems and no key. What happens?", ["It opens", "It stays shut", "It opens halfway"], 1, "AND needs both to be true."),
      it(3, "Bonus: when score > 100, add a heart. Which score should you test to be sure it works right?", ["50 only", "100 and 101", "1,000 only"], 1, "Test right at the edge, on both sides."),
    ],
    after: [
      it(1, "What does a player try to reach?", ["The goal", "The rule", "The grid"], 0, "The goal gives the game a point."),
      it(1, "Where is (0, 0)?", ["The origin", "The top corner", "Off the grid"], 0, "Both numbers start there."),
      it(1, "A box with a name that holds a changing number is a...", ["Variable", "Level", "Pixel"], 0, "Like gems, hearts or score."),
      it(2, "A drone at (3, −2) moves 4 up. Where is it?", ["(3, 2)", "(7, −2)", "(3, −6)"], 0, "−2 + 4 = 2."),
      it(2, "\"At least 12 points\" is written...", ["points > 12", "points ≥ 12", "points < 12"], 1, "At least 12 includes 12."),
      it(2, "Players quit at the same jump every time. Best next move?", ["Change that jump, then test again", "Rebuild the whole game", "Tell players to practice"], 0, "One change, right where the trouble is."),
      it(3, "How far apart are (2, −4) and (2, 3)?", ["7", "1", "5"], 0, "From −4 to 3 is 7 steps."),
      it(3, "Freeze the robots when hearts < 2 OR you have the key. You have 3 hearts and the key. What happens?", ["They freeze", "Nothing", "You lose a heart"], 0, "OR needs only one to be true."),
      it(3, "A level has 9 gems. The door opens when gems > 9. What's true?", ["It opens at 9", "It can never open", "It's always open"], 1, "There's no tenth gem."),
    ],
  },
  {
    id: "read-deep",
    name: "Read Like a Detective",
    bucket: "words",
    line: "Prove it, boil it down, crack the hard words, and catch a weak argument.",
    standards: [
      { code: "CCSS RI.6.1", says: "Cite evidence to support what a text says and what you infer" },
      { code: "CCSS RI.6.2", says: "Find the central idea and summarize without opinions" },
      { code: "CCSS RI.6.4", says: "Work out what words mean from how they're used" },
      { code: "CCSS RI.6.8", says: "Trace and evaluate an argument and its claims" },
    ],
    lessons: [
      {
        id: "prove", title: "Prove it", minutes: 6,
        ways: {
          plain: ["When you say something about a text, back it up with a line from the text. That's evidence.", "Sometimes the text doesn't say it outright, and you put clues together. That's an inference. It still needs proof.", "Try this: \"I think ___ because the text says ___.\" If you can't fill in the second blank, look again."],
          story: ["Three kids read the same page about a missing drone. \"The mechanic took it,\" said one. \"How do you know?\" \"He seems like the type.\"", "The second kid pointed to a line: \"There was fresh blue paint on the mechanic's sleeve.\" She flipped back a page. \"And the drone was blue.\"", "The third kid closed the book. \"That's a case,\" he said."],
          steps: ["Say what you think.", "Find the line that made you think so.", "Put your finger on it and read it out loud.", "Ask: does this really prove it, or do I just like it?", "Write it: I think ___ because the text says ___."],
        },
        lab: { ask: "Amara thinks there's water under the valley. Tap the line that's her best evidence.", lines: WELLS.split(/(?<=[.”"]) (?=[A-Z"])/), right: 3, why: "Plants that stay green in the dry season are getting water from somewhere. That's what she noticed, and everything after it follows from that." },
        ask: [
          { q: "What's an inference?", options: ["A wild guess", "Something you work out from clues in the text", "A line copied from the text"], right: 1, why: "It isn't stated, but the clues point to it." },
          { q: "Which one gives evidence?", options: ["\"She's nervous. I can tell.\"", "\"She's nervous, because the text says her hands wouldn't stay still.\"", "\"Everybody gets nervous.\""], right: 1, why: "It points to a line you can check." },
        ],
      },
      {
        id: "boil", title: "Boil it down", minutes: 6,
        ways: {
          plain: ["The central idea is what the whole piece is mostly about, and what it says about that.", "Details hold it up. If you can take a sentence out and the point still stands, it was a detail.", "A summary is the central idea plus the few details that matter, in your own words. Leave your opinion out."],
          story: ["Grandpa asked what the article was about. \"Bats,\" said Jo. \"What about them?\" \"They eat a lot of bugs. And there's a thing about agave.\"", "\"So what's the point?\" Jo thought about it. Bugs. Seeds. Farmers. \"Bats help farmers more than people think,\" she said.", "\"There it is,\" said Grandpa. \"Now I don't have to read it.\""],
          steps: ["Finish this: it's about ___.", "Now finish this: it says ___ about that.", "Check it against each paragraph. Does it fit all of them?", "Add two or three details that hold it up.", "Cut anything that starts with \"I think\"."],
        },
        lab: { ask: "Tap the sentence that comes closest to the central idea.", lines: BATS.split(/(?<=\.) (?=[A-Z])/), right: 0, why: "Every other sentence is a reason farmers love bats. This one says what they all add up to." },
        ask: [
          { q: "Which belongs in a summary?", options: ["Your favorite part", "The main point in your own words", "Every fact"], right: 1, why: "Short, fair and in your words." },
          { q: "Best summary of the bat passage?", options: ["Bats are cute and misunderstood", "Bats help farmers by eating pests and spreading seeds", "Agave comes from flowers"], right: 1, why: "It covers the whole piece, with no opinion." },
        ],
      },
      {
        id: "words", title: "Crack the word", minutes: 5,
        ways: {
          plain: ["You don't have to stop every time you hit a hard word. The sentences around it usually help.", "Look for a definition, an example, an opposite, or a hint in the mood. Then try your guess in the sentence and see if it still makes sense.", "Word parts help too. In \"terraform\", terra means earth and form means shape: to shape a place like Earth."],
          story: ["The sign said the bridge was \"impassable\". Two hikers stopped.", "\"What's impassable?\" \"Look at it,\" said the other one. Half the boards were gone. \"Im- means not, like impossible. And there's pass right in the middle.\"", "They took the long way."],
          steps: ["Read past the word to the end of the sentence.", "Look for a clue: an example, an opposite, or the mood.", "Check the parts: im-, re-, terra, -less.", "Make a guess.", "Put your guess in the sentence. Does it still work?"],
        },
        ask: [
          { q: "\"The storm was relentless. It didn't let up for three days.\" Relentless means...", options: ["Never stopping", "Warm", "Quiet"], right: 0, why: "\"Didn't let up\" is the clue." },
          { q: "\"Unlike her talkative brother, Sol was reticent.\" Reticent means...", options: ["Loud", "Not saying much", "Tall"], right: 1, why: "\"Unlike\" tells you it's the opposite of talkative." },
        ],
      },
      {
        id: "weigh", title: "Is that a good reason?", minutes: 7,
        ways: {
          plain: ["An argument has a claim (what they want you to believe), reasons, and evidence.", "Good evidence is about the claim, and you could check it. Weak support sounds like \"everybody knows\" or \"it's just better\".", "One weak reason doesn't make a claim wrong. It means you shouldn't count that one."],
          story: ["Two kids asked the council for a later bedtime siren. \"Everybody hates it,\" said the first.", "The second put a chart on the table. \"We asked 60 people. 44 want it an hour later. Here's why, in their words.\"", "The council argued about the first one for ten minutes. They voted on the second one in two."],
          steps: ["Find the claim. What do they want?", "List each reason.", "Ask of each: is it about the claim? Could I check it?", "Cross out the ones that fail.", "Look at what's left. Is it enough?"],
        },
        lab: { ask: "Tap the weakest reason in this argument.", lines: BIKES.split(/(?<=\.) (?=[A-Z])/), right: 4, why: "\"Cooler\" is an opinion, and nobody can check it. The other reasons give numbers." },
        ask: [
          { q: "Which is the strongest support for \"our park needs lights\"?", options: ["Lights are nice", "Twelve people reported falls after dark last year", "Every park should have them"], right: 1, why: "It's about the claim, and you could check it." },
          { q: "\"Everybody knows this phone is best.\" What's wrong with that?", options: ["It isn't evidence", "It's too long", "Phones aren't real"], right: 0, why: "A lot of people saying it doesn't prove it." },
        ],
      },
    ],
    before: [
      it(1, "What is evidence?", ["A line or fact that backs you up", "How you feel", "The title"], 0, "It's what you point to."),
      it(1, "How full is the reading room on Mondays now?", ["Empty", "Every table is taken", "It's closed"], 1, "The passage says every table is taken until nine.", LIB),
      it(1, "A summary should be...", ["Short and in your own words", "Longer than the text", "Your opinion"], 0, "Short and fair."),
      it(2, "What is the passage mostly about?", ["A man who reads", "Night hours bringing people into the library", "How heating works"], 1, "Every sentence adds to that.", LIB),
      it(2, "\"The soup was so bland that he added salt, pepper and hot sauce.\" Bland means...", ["Without much taste", "Very hot", "Green"], 0, "He kept adding flavor."),
      it(2, "Which line best shows the hours helped someone?", ["Some people come for the quiet", "He hadn't finished a book in ten years, and he had just finished three", "On Mondays, the room used to be empty"], 1, "It shows a change in one person's life.", LIB),
      it(3, "What can you infer about some of the visitors?", ["Their homes may be cold", "They dislike books", "They work at the library"], 0, "Some come \"because the heat works\".", LIB),
      it(3, "Claim: \"The night hours should stay.\" Which reason is weakest?", ["Every table is full until nine", "Night is the best time of day", "People are finishing more books"], 1, "It's a taste, and it can't be checked."),
      it(3, "\"He was frugal, saving string and washing foil to use again.\" Frugal means...", ["Careful not to waste", "Forgetful", "Rich"], 0, "The examples are all about not wasting."),
    ],
    after: [
      it(1, "\"I think ___ because the text says ___.\" What goes in the second blank?", ["Evidence", "Your name", "A question"], 0, "It's what backs up the first blank."),
      it(1, "How long did the second well last?", ["A month", "A year", "It never ran dry"], 1, "\"The second lasted a year.\"", WELLS),
      it(1, "The central idea is...", ["What the whole piece is mostly saying", "The longest sentence", "The last word"], 0, "Everything else holds it up."),
      it(2, "What is the passage mostly about?", ["Using clues to find water", "Drawing in notebooks", "Why plants are green"], 0, "Amara reads the land to find where water runs.", WELLS),
      it(2, "\"The path was treacherous: icy, narrow and dark.\" Treacherous means...", ["Dangerous", "Pretty", "Short"], 0, "The three examples are all dangers."),
      it(2, "Which line shows Amara was careful?", ["The first well ran dry in a month", "She stopped the crew and walked the valley with a notebook", "\"That's not luck,\" she said"], 1, "She looked before she dug.", WELLS),
      it(3, "What can you infer about the first two wells?", ["Nobody studied the valley before digging them", "Amara dug them alone", "They were dug in a river"], 0, "Amara stopping to look first is described as something new.", WELLS),
      it(3, "Claim: \"Dig the third well on Amara's curve.\" Which is the best support?", ["Amara is confident", "Plants along it stay green in the dry season", "Curves look nice on maps"], 1, "It's about the claim, and you could go and check."),
      it(3, "\"Her explanation was lucid. Even the youngest kids followed it.\" Lucid means...", ["Clear", "Secret", "Long"], 0, "If the youngest could follow it, it was clear."),
    ],
  },
];
export const ACADEMY: AcademyCourse[] = [...MIDDLE.map((c) => ({ ...c, school: "middle" as const })), ...HIGH, ...HIGH_MORE, ...HIGH_910];
export const academyCourse = (id: string) => ACADEMY.find((c) => c.id === id);
export const LESSON_POINTS = 30;
export const COURSE_POINTS = 100;

/* The check. Six questions. It starts in the middle and follows you up or down. */
export const CHECK_LEN = 6;
export const BEST = 15; // 2, 3, 3, 3, then 2, 2: every answer right
export function nextItem(pool: Item[], used: number[], level: number): number {
  for (const lv of level === 3 ? [3, 2, 1] : level === 2 ? [2, 1, 3] : [1, 2, 3]) {
    const i = pool.findIndex((q, k) => q.lv === lv && !used.includes(k));
    if (i >= 0) return i;
  }
  return -1;
}
export const checkScore = (got: number) => Math.round((100 * Math.min(got, BEST)) / BEST);
