// The build lab: things to make with your hands, then test three times each way
// and write down the numbers.

import type { BucketId } from "../../buckets";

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
  test: { ask: string; ways: [string, string]; unit: string; better: "high" | "low" | "none"; max: number };
  think: string;
  job: string;
  careful?: string;
  color: string;
  icon: "hand" | "plane" | "ice" | "marble" | "dice" | "film";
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
];
export const build = (id: string) => BUILDS.find((b) => b.id === id);
