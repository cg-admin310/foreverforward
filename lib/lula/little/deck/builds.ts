// The build lab: things to make with your hands, then test three times each way
// and write down the numbers.

import type { BucketId } from "../../buckets";
import type { Test } from "../../catalog";

export const BUILD_POINTS = 60;
export interface Build {
  id: string;
  name: string;
  line: string;
  bucket: BucketId;
  mins: string;
  need: string[];
  steps: string[];
  /** The part that makes it science: change one thing. */
  test: Test;
  think: string;
  job: string;
  careful?: string;
  color: string;
  icon: "hand" | "plane" | "ice" | "marble" | "dice" | "film" | "rocket" | "tower" | "lanes" | "map" | "jar" | "zine";
}
export const BUILDS: Build[] = [
  { id: "grabber", name: "Cardboard robot hand", line: "Pull the strings and the fingers close.", bucket: "science", mins: "45 minutes", color: "#ffc542", icon: "hand",
    need: ["Stiff cardboard", "5 straws", "String or yarn", "Tape", "Scissors", "A pencil"],
    steps: ["Trace your hand on the cardboard, wrist and all. Draw it a little fatter than yours. Cut it out.", "Look at where your own fingers bend. Draw lines across each cardboard finger there, then fold on the lines.", "Cut the straws into short pieces. Tape one piece between each pair of folds, and one on the palm under each finger.", "Tape a string to each fingertip. Run it down through the straws and out at the wrist.", "Hold the wrist and pull a string. Which finger moves? If it twists, check that your straws are in a straight line."],
    test: { ask: "How many paper balls can it pick up in 30 seconds?", ways: ["Plain fingertips", "Tape on the tips, sticky side out"], unit: "balls", better: "high", max: 60 },
    think: "Your real fingers work like this too. The muscles are mostly in your arm, and they pull on long cords. Why put the muscles so far away?",
    job: "People who design robot hands and artificial hands start with cardboard and string too." },
  { id: "glider", name: "Glider lab", line: "Same paper, two designs. Which one goes farther?", bucket: "science", mins: "30 minutes", color: "#8fb7ff", icon: "plane",
    need: ["4 sheets of paper", "2 paper clips", "A tape measure", "Tape for a starting line", "A hallway or a gym"],
    steps: ["Fold the best paper glider you know. If you don't know one, ask somebody to teach you theirs.", "Put tape on the floor. That's where your toes go, every time.", "Throw it a few times to warm up. Don't count these.", "Now throw three that count. Measure from the tape to where it stops.", "Clip a paper clip to the nose. Change nothing else. Throw three more."],
    test: { ask: "How far does it fly?", ways: ["No clip", "Clip on the nose"], unit: "feet", better: "high", max: 200 },
    think: "Why only change one thing? What would you know if you added a clip and also folded new wings?",
    job: "Test engineers fly a design, change one thing and fly it again. It can take hundreds of flights." },
  { id: "ice", name: "Save the ice cube", line: "Build a box that keeps the heat out.", bucket: "science", mins: "20 minutes to build, then you wait", color: "#7be0ea", icon: "ice",
    need: ["Ice cubes, all the same size", "2 small cups or boxes", "Things to wrap with: foil, a towel, paper, bubble wrap", "Tape", "A clock"],
    steps: ["Guess first. Which wrap will save the ice the longest? Write it down.", "Wrap one cup with your first pick and one with your second. Cover the bottom and make a lid.", "Put one ice cube in each cup, at the same moment. Close the lids.", "Set them side by side, out of the sun. Look every 15 minutes, and look fast.", "Write down how many minutes each cube lasted. Want three tries? Do one a day."],
    test: { ask: "How many minutes until it's all water?", ways: ["First wrap", "Second wrap"], unit: "minutes", better: "high", max: 900 },
    think: "A computer has the opposite problem. It needs the heat to get out. Would your best wrap be good for a computer or bad for it?",
    job: "In a data center, people plan every inch of air so heat has a way out." },
  { id: "marble", name: "Slowest marble run", line: "The marble has to get there. Just not soon.", bucket: "science", mins: "60 minutes", color: "#ff9d76", icon: "marble",
    need: ["A big piece of cardboard", "Paper towel tubes", "Tape", "Scissors", "1 marble", "A timer"],
    steps: ["Lean the cardboard on a wall. The marble starts at the top and finishes in a cup.", "Cut the tubes the long way, so each one makes two ramps.", "Tape up one ramp and roll the marble. Where does it fly off? Put the next ramp there.", "Keep going to the bottom. Every time it gets stuck, fix just that spot.", "Now slow it down. Try flatter ramps, more turns or a bumpy floor."],
    test: { ask: "How many seconds from top to bottom?", ways: ["First version", "After you changed one thing"], unit: "seconds", better: "high", max: 120 },
    think: "What slowed it down the most? Does slow use the same tricks as fast, just backward?",
    job: "Ride designers do this for roller coasters. So do people who plan how packages roll through a warehouse.",
    careful: "Marbles are a choking hazard. Keep them away from little kids and pets." },
  { id: "board-game", name: "Make a board game", line: "Your rules. Real players.", bucket: "words", mins: "An afternoon", color: "#c5a3ff", icon: "dice",
    need: ["A big sheet of paper", "Markers", "Index cards or scrap paper", "Buttons or coins for pieces", "1 die", "2 people who will be honest"],
    steps: ["Decide where it happens and what the players want. Get out of somewhere? Collect something? Get there first?", "Draw a path with about 25 spaces. Make six of them special.", "Write ten cards. Some help, some hurt, one is funny.", "Write the rules on one page. Say how you start, what you do on a turn and how you win.", "Hand it to two people and don't explain anything. Watch where they get stuck. That's what to fix."],
    test: { ask: "How fun was it, from 1 to 10? Ask your players.", ways: ["First version", "After you fixed it"], unit: "points", better: "high", max: 10 },
    think: "Where did your players get confused? Was it them, or was it your rules?",
    job: "Game designers watch people play and stay quiet. It's the hardest part of the job." },
  { id: "flip-movie", name: "Stop-motion movie", line: "Move it a tiny bit. Take a picture. Do that a lot.", bucket: "words", mins: "60 minutes", color: "#4fd8c4", icon: "film",
    need: ["A phone or tablet, with your grown-up's okay", "Something to hold it still, like a stack of books", "A toy, clay or paper cutouts", "A lamp"],
    steps: ["Tell the story in one sentence. Somebody wants something, and something goes wrong.", "Prop the camera up so it can't move. Turn on the lamp and close the curtains, so the light stays the same.", "Take a picture. Move your character the width of a pencil. Take another. Keep your hands out of the shot.", "Take at least 24 pictures. Then flip through them fast, or use a free stop-motion app with a grown-up.", "Watch it. Does it look jumpy? Smaller moves make it smooth."],
    test: { ask: "How many pictures did you use for one second?", ways: ["First scene", "Smoother scene"], unit: "pictures", better: "none", max: 30 },
    think: "Movies usually show 24 pictures every second. How many would you need for a one minute movie?",
    job: "Animators plan every tiny move. Some movies take years to finish." },
  { id: "straw-rocket", name: "Straw rocket", line: "Paper, a straw and one big breath.", bucket: "science", mins: "30 minutes", color: "#ff8fc0", icon: "rocket",
    need: ["Paper", "A straw", "A pencil", "Tape", "Scissors", "A tape measure"],
    steps: ["Cut a strip of paper about as long as your hand. Roll it around the pencil and tape it into a tube.", "Slide it off. Fold over one end and tape it shut, so no air leaks out. That's the nose.", "Slide the open end onto the straw. It should be loose enough to slide off.", "Put tape on the floor for a launch line. Aim where there are no people, and blow one hard puff.", "Launch three with no fins. Then tape on three paper fins near the open end and launch three more."],
    test: { ask: "How far does it fly?", ways: ["No fins", "Three fins"], unit: "feet", better: "high", max: 100 },
    think: "Your breath pushes the rocket for less than a second. What keeps it going straight after that?",
    job: "Lonnie Johnson was an engineer on NASA missions. At home he used squeezed air to push water, and that turned into the Super Soaker." },
  { id: "quake-tower", name: "Shake-proof tower", line: "Can your building ride out an earthquake?", bucket: "science", mins: "45 minutes", color: "#ffb35c", icon: "tower",
    need: ["About 20 straws or strips of rolled paper", "Tape", "A cookie sheet or a tray", "A small book", "A timer"],
    steps: ["Build a tower at least three straws tall. Start with squares, like a box on top of a box.", "Tape its feet to the tray. Set the small book on top.", "Slide the tray back and forth, fast but the same way every time. Time how long the tower stands.", "Fix it. Then tape a straw from corner to corner on every side, so each square turns into triangles.", "Shake it again, the same way as before."],
    test: { ask: "How many seconds did it stand?", ways: ["Squares only", "With corner straws"], unit: "seconds", better: "high", max: 120 },
    think: "Push on the corner of a square and it leans over. Push on a triangle. What's different?",
    job: "In Los Angeles, engineers add steel braces to older buildings so they can stand up to a quake." },
  { id: "dice-race", name: "The unfair race", line: "Eleven racers. Two dice. Somebody has a secret.", bucket: "math", mins: "40 minutes", color: "#c9f23c", icon: "lanes",
    need: ["A big sheet of paper", "A ruler", "2 dice", "11 buttons or coins"],
    steps: ["Draw 11 lanes. Number them 2 to 12. Make each lane ten spaces long.", "Put a racer at the start of every lane. Everybody playing picks a favorite.", "Roll both dice and add them. That lane's racer moves one space. Keep going until somebody wins.", "Race again. Did the same part of the board win?", "Now count. Roll the dice 36 times and write down how many sevens you get and how many twos. Do that three times."],
    test: { ask: "In 36 rolls, how many times did it come up?", ways: ["Seven", "Two"], unit: "rolls", better: "none", max: 36 },
    think: "How many ways can two dice make 7? How many ways can they make 2? Write them all out.",
    job: "Game designers work out the chances before they pick the rules. So do people who plan for storms." },
  { id: "treasure-map", name: "Hide it, map it", line: "Your words have to get them there.", bucket: "talk", mins: "45 minutes", color: "#8be08a", icon: "map",
    need: ["Paper", "Markers", "Something small to hide", "A partner", "A timer"],
    steps: ["Hide the treasure indoors, or in a yard with a grown-up's okay. Don't let anybody see.", "Write directions using steps and turns. No pointing, and no saying the name of the hiding spot.", "Give your partner only the words. Time them, and don't help. Watch where they go wrong.", "Hide it somewhere new. This time, write the words and draw a map with a key.", "Time them again. Then trade, so they hide it and you hunt."],
    test: { ask: "How many minutes did it take to find?", ways: ["Words only", "Words and a map"], unit: "minutes", better: "low", max: 60 },
    think: "Your partner got lost somewhere. Which word did that, and what would you say instead?",
    job: "People who answer 911 calls give and get directions fast. Every word has to be clear." },
  { id: "settle-jar", name: "Settle-down jar", line: "Shake it up. Watch it get quiet.", bucket: "mind", mins: "30 minutes", color: "#b79cff", icon: "jar",
    need: ["A clear plastic jar with a tight lid", "Warm water", "2 spoons of glitter", "Clear glue", "Tape", "A timer"],
    steps: ["Fill the jar almost to the top with warm water. Add one spoon of glitter.", "Close the lid tight and shake it for five seconds. Time how long until the glitter is on the bottom. Do it three times.", "Open it over a sink. Pour out a little water and stir in a big squeeze of clear glue.", "Shake it and time it again, three times.", "Which one do you like better? Have a grown-up tape the lid shut for good."],
    test: { ask: "How many seconds until the glitter settles?", ways: ["Just water", "Water and glue"], unit: "seconds", better: "none", max: 900 },
    think: "When you're upset, your thoughts swirl like that. You can't push them down. What do you do while you wait?",
    job: "School counselors use tools like this one. They help kids notice a feeling, and give it time to settle.",
    careful: "Pour leftover glitter water through a paper towel and put the glitter in the trash, not down the drain." },
  { id: "tiny-book", name: "Eight-page tiny book", line: "One sheet of paper. One person more kids should know.", bucket: "words", mins: "60 minutes", color: "#ff9d76", icon: "zine",
    need: ["1 sheet of paper", "Scissors", "Markers", "A library book, or a website your grown-up picks", "Someone to read it"],
    steps: ["Fold the paper in half three times, then open it flat. You'll see eight boxes.", "Fold it in half the short way. Cut the middle line from the fold to the next crease. Open it, fold it the long way and push the ends together until it makes a book.", "Pick a real person you think more kids should know about. Find six true things. Check each one in two places.", "Write one true thing on each page and draw a picture for it. Save the front and back for the covers.", "Let somebody read it once. Take it back and ask what they remember. Make the forgotten pages better, then try a new reader."],
    test: { ask: "How many of the six facts did your reader remember?", ways: ["First version", "After you fixed it"], unit: "facts", better: "high", max: 6 },
    think: "Which page did people remember? Was it the words, the picture or the surprise?",
    job: "Children's book authors read to real kids first, and change the pages where the kids stop listening." },
];
export const build = (id: string) => BUILDS.find((b) => b.id === id);
