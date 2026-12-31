// Five more high school courses, aimed at 9th and 10th grade: algebra,
// probability, biology, reading for persuasion, and making decisions. Same
// shape and rules as academy.ts.
//
// Facts they lean on, so the next person can check them:
//  - Genetics: humans have 46 chromosomes in 23 pairs, one of each pair from
//    each parent. Sickle cell disease is recessive, and one copy of the gene
//    (sickle cell trait) gives some protection against malaria. Human height
//    is shaped by many genes and by nutrition. Attached earlobes and tongue
//    rolling are NOT used as examples, because they aren't single-gene traits.
//  - Probability: expected value is each outcome times its chance, added up.
//  - Rhetoric: ethos, pathos and logos are Aristotle's three appeals.
// The lottery, the phone plans and the ads are made up for the lessons.

import type { AcademyCourse, Item } from "./academy";

const it = (lv: 1 | 2 | 3, q: string, options: string[], right: number, why: string, read?: string): Item => ({ lv, q, options, right, why, read });

const PLANS = "Plan A costs $20 a month plus $5 for every gigabyte of data. Plan B costs $40 a month plus $1 for every gigabyte. Nia uses about 3 gigabytes a month. Her brother Cole uses about 8.";
const RAFFLE = "A school club sells 200 raffle tickets at $2 each. One ticket wins a $100 gift card. Ten tickets win a $5 snack pass. The other 189 tickets win nothing. The club keeps what's left for its trip.";
const PEAS = "A plant breeder crosses two pea plants. Both have purple flowers, and both carry one hidden gene for white. Purple is dominant. Out of 40 seedlings, 31 grow purple flowers and 9 grow white.";
const AD = "Tired of being the slow one? Nine out of ten pro runners we asked wear Bolt shoes. Doctor-designed foam returns 12% more energy in lab tests. Only 500 pairs left. Don't let your team down.";
const SPEECH = "I've lived on Maple Street for eleven years, and I walk my kids across that corner every morning. Last year there were six crashes there, and the city's own count shows 900 cars an hour at rush hour. Nobody should have to be brave to get to school. A stop sign costs less than one ambulance ride.";
const JOBS = "Ty has two summer job offers. The pool pays $17 an hour for 20 hours a week, and it's a 10-minute walk. The warehouse pays $20 an hour for 20 hours a week, but the bus costs $5 a day, five days a week, and takes an hour each way. Ty's friends all work at the warehouse.";

export const HIGH_910: AcademyCourse[] = [
  {
    id: "lines-predict",
    school: "high",
    name: "Lines That Predict",
    bucket: "math",
    line: "Turn a rate into a line, read what it says, and find where two deals cross.",
    standards: [
      { code: "CCSS HSF-IF.B.6", says: "Find and explain the rate of change of a function" },
      { code: "CCSS HSF-LE.A.2", says: "Build a linear function from a description, a graph or two points" },
      { code: "CCSS HSA-CED.A.2", says: "Write equations in two variables to show how quantities are related" },
      { code: "CCSS HSA-REI.C.6", says: "Solve a system of two linear equations" },
    ],
    lessons: [
      {
        id: "rate", title: "Slope is a rate", minutes: 6,
        ways: {
          plain: ["A rate tells you how much one thing changes when another goes up by one. Dollars per hour. Miles per gallon. Points per game.", "On a graph, that rate is the slope: how far the line rises for each step to the right. To find it from two points, divide the change in y by the change in x.", "Earn $45 after 3 hours and $105 after 7. The change is $60 over 4 hours, so the slope is 15. That's $15 an hour."],
          story: ["Zoe got two texts from her cousin about a babysitting job. \"I made $45 for 3 hours.\" Then, a week later: \"$105 for 7 hours.\"", "\"So what does it pay?\" Zoe's mom asked. Zoe subtracted. Sixty more dollars, four more hours.", "\"Fifteen an hour,\" she said. \"Both times.\" She texted back: \"Do they need a second sitter?\""],
          steps: ["Pick two points you know.", "Subtract the y values. That's the rise.", "Subtract the x values in the same order. That's the run.", "Divide rise by run.", "Say it with units: dollars per hour, miles per gallon."],
        },
        ask: [
          { q: "A car has gone 60 miles after 1 hour and 180 miles after 3 hours. What's the slope?", options: ["60 miles per hour", "120 miles per hour", "180 miles per hour"], right: 0, why: "The change is 120 miles over 2 hours. 120 ÷ 2 = 60." },
          { q: "A line goes down from left to right. What does that say about the slope?", options: ["It's zero", "It's positive", "It's negative"], right: 2, why: "As x goes up, y goes down. That's a negative rate, like a phone battery draining." },
        ],
      },
      {
        id: "start", title: "Where it starts", minutes: 6,
        ways: {
          plain: ["A line needs two things: where it starts and how fast it changes. We write it y = mx + b. The m is the slope. The b is the starting amount, where the line crosses the y-axis.", "A gym charges $30 to join and $10 a month. The cost after x months is y = 10x + 30. The 30 is there before you've gone once.", "To read any line, ask two questions. What do I have at zero? What changes each time x goes up by one?"],
          story: ["Marco had $80 saved and added $25 every week from mowing lawns. His little sister asked when he'd have enough for a $330 bike.", "He wrote it on the fridge whiteboard: y = 25x + 80. \"The 80 is what I've got. The 25 is what I add.\"", "She pointed at the 330. He worked it out: 250 more dollars, at 25 a week. \"Ten weeks,\" he said, and wrote the date."],
          steps: ["Find the starting amount. That's b.", "Find the amount that changes each step. That's m.", "Write y = mx + b with your numbers.", "Put in an x to see what y will be.", "Or set y to a goal and solve for x."],
        },
        lab: { ask: "Tap the sentence that gives the starting amount, the b in y = mx + b, for Plan A.", lines: ["Plan A costs $20 a month plus $5 for every gigabyte of data.", "Nia uses about 3 gigabytes a month.", "Her brother Cole uses about 8."], right: 0, why: "The $20 is what Plan A costs at zero gigabytes. The $5 is the slope. So y = 5x + 20." },
        ask: [
          { q: "A taxi charges $4 to get in and $2 a mile. Which equation gives the cost for x miles?", options: ["y = 4x + 2", "y = 2x + 4", "y = 6x"], right: 1, why: "The $4 is the start. The $2 changes with each mile." },
          { q: "y = 12x + 50 shows your savings after x weeks. What does the 50 mean?", options: ["What you add each week", "How many weeks you save", "What you started with"], right: 2, why: "At x = 0, y is 50. That's the starting amount." },
        ],
      },
      {
        id: "cross", title: "Where two lines cross", minutes: 7,
        ways: {
          plain: ["When you compare two deals, each one is a line. Where they cross, the two cost the same. On one side of that point, one deal wins. On the other side, the other does.", "To find the crossing, set the two equations equal. Plan A is y = 5x + 20. Plan B is y = x + 40. So 5x + 20 = x + 40, which gives 4x = 20, and x = 5.", "At 5 gigabytes they both cost $45. Use less than that and A is cheaper. Use more and B is."],
          story: ["Nia and Cole were arguing about which phone plan was the better deal. Nia said A. Cole said B. Their dad said, \"You're both right.\"", "He drew two lines on the back of an envelope. One started low and climbed fast. One started high and climbed slowly. They crossed at 5 gigabytes.", "Nia uses 3, so A saves her money. Cole uses 8, so B saves him. \"The question was never which plan,\" their dad said. \"It was how much you use.\""],
          steps: ["Write an equation for each deal.", "Set the right sides equal to each other.", "Solve for x. That's where they cross.", "Put that x back in to find the cost there.", "Check a number on each side to see which deal wins where."],
        },
        ask: [
          { q: "Gym A is y = 10x + 60. Gym B is y = 25x. After how many months do they cost the same?", options: ["2 months", "4 months", "6 months"], right: 1, why: "10x + 60 = 25x, so 60 = 15x, and x = 4." },
          { q: "Using the plans above, what does Cole pay on Plan B at 8 gigabytes?", options: ["$48", "$60", "$40"], right: 0, why: "Plan B is y = x + 40. At 8 gigabytes, that's 8 + 40 = 48." },
        ],
      },
      {
        id: "trust", title: "How far can you trust it?", minutes: 6,
        ways: {
          plain: ["A line is a model. It fits the real thing for a while, and then it stops fitting.", "If a plant grows 2 centimeters a week for a month, the line says it will be taller than your house in a few years. It won't. Predicting far past your data is where lines go wrong.", "So ask three things. Does the rate really stay the same? How far past what I measured am I reaching? And does the answer make sense in real life?"],
          story: ["Coach had timed Deja's mile every month. Each month she was 10 seconds faster. He drew the line on a clipboard and grinned. \"At this rate, you'll run a four-minute mile in two years.\"", "Deja kept following the line with her finger. \"And a zero-minute mile in four.\"", "Coach looked at the clipboard for a while. \"Okay,\" he said. \"It's good for about this season.\""],
          steps: ["Check that the points really fall close to a line.", "Note the smallest and largest x you measured.", "Predict inside that range with confidence.", "Predict a little past it with care.", "Far past it, ask if the answer could even be real."],
        },
        ask: [
          { q: "A puppy gains 2 pounds a month for its first 6 months. What's the safest prediction?", options: ["Its weight next month", "Its weight in 10 years", "Its weight in 50 years"], right: 0, why: "Next month is just past the data. Dogs stop growing, so the line fails later on." },
          { q: "A line says a store will sell −40 jackets in July. What does that tell you?", options: ["The store owes people jackets", "The math is wrong", "The line doesn't fit that far out"], right: 2, why: "You can't sell fewer than zero. The model has been stretched too far." },
        ],
      },
    ],
    before: [
      it(1, "What does slope tell you?", ["Where a line starts", "How fast something changes", "How long a line is"], 1, "It's the change in y for each step in x."),
      it(1, "In y = mx + b, what is b?", ["The starting amount", "The slope", "The answer"], 0, "It's the value of y when x is zero."),
      it(1, "You earn $12 an hour. How much do you earn in 5 hours?", ["$17", "$50", "$60"], 2, "12 × 5 = 60."),
      it(2, "A line passes through (2, 10) and (6, 30). What's the slope?", ["5", "20", "4"], 0, "The change is 20 over 4. 20 ÷ 4 = 5."),
      it(2, "A pool costs $8 to enter and $3 an hour. Which equation gives the cost for x hours?", ["y = 8x + 3", "y = 3x + 8", "y = 11x"], 1, "The $8 is the start. The $3 changes each hour."),
      it(2, "y = 15x + 40 shows the cost of a repair after x hours. What does it cost for 2 hours?", ["$57", "$110", "$70"], 2, "15 × 2 = 30, and 30 + 40 = 70."),
      it(3, "What does Nia pay on Plan A?", ["$35", "$43", "$23"], 0, "Plan A is 5x + 20. At 3 gigabytes, that's 15 + 20.", PLANS),
      it(3, "At how many gigabytes do the two plans cost the same?", ["4", "5", "10"], 1, "5x + 20 = x + 40, so 4x = 20, and x = 5.", PLANS),
      it(3, "A line fits a child's height from age 2 to age 10. Where is it least safe to use?", ["Age 6", "Age 11", "Age 40"], 2, "People stop growing. Far past the data, the line stops fitting."),
    ],
    after: [
      it(1, "A slope of 15 dollars per hour means...", ["You start with $15", "You work 15 hours", "Each hour adds $15"], 2, "Slope is the change for each step of one."),
      it(1, "Where does a line cross the y-axis?", ["At the slope", "At the starting amount, b", "At zero every time"], 1, "It's the value of y when x is zero."),
      it(1, "Two lines cross. What's true at that point?", ["Both have the same x and y", "One line ends", "The slopes are the same"], 0, "At the crossing, both deals give the same result."),
      it(2, "A line passes through (1, 7) and (4, 19). What's the slope?", ["12", "4", "3"], 1, "The change is 12 over 3. 12 ÷ 3 = 4."),
      it(2, "You have $60 and save $20 a week. Which equation gives your savings after x weeks?", ["y = 60x + 20", "y = 80x", "y = 20x + 60"], 2, "The $60 is the start. The $20 is added each week."),
      it(2, "Using y = 20x + 60, how many weeks until you have $200?", ["7 weeks", "10 weeks", "13 weeks"], 0, "200 − 60 = 140, and 140 ÷ 20 = 7."),
      it(3, "Who should pick Plan B?", ["Nia, at 3 gigabytes", "Cole, at 8 gigabytes", "Neither of them"], 1, "Past 5 gigabytes, Plan B is cheaper. Cole pays $48 on B and $60 on A.", PLANS),
      it(3, "Shop A charges y = 6x + 30. Shop B charges y = 10x + 10. Where do they cross?", ["x = 5", "x = 2", "x = 10"], 0, "6x + 30 = 10x + 10, so 20 = 4x, and x = 5."),
      it(3, "A runner gets 10 seconds faster every month this season. Why can't that line go on for years?", ["Lines can't go down", "Ten seconds is too small to count", "Her time can't keep dropping toward zero"], 2, "A real limit exists. The line only fits for a while."),
    ],
  },
  {
    id: "chance-risk",
    school: "high",
    name: "What Are the Chances?",
    bucket: "math",
    line: "Count the outcomes, work out what a bet is really worth, and size up a risk.",
    standards: [
      { code: "CCSS HSS-CP.A.2", says: "Understand when two events are independent" },
      { code: "CCSS HSS-CP.B.7", says: "Use the addition rule to find the chance of A or B" },
      { code: "CCSS HSS-MD.A.2", says: "Calculate the expected value of a random outcome" },
      { code: "CCSS HSS-MD.B.5", says: "Weigh the outcomes of a decision using probabilities and payoffs" },
    ],
    lessons: [
      {
        id: "count", title: "Count what could happen", minutes: 6,
        ways: {
          plain: ["A probability is a fraction: the outcomes you want, over all the outcomes that could happen, when each is equally likely.", "A die has 6 sides. Three are even. So the chance of an even number is 3 out of 6, which is one half, or 50%.", "Every probability sits between 0 and 1. Zero means it can't happen. One means it will. And the chance of something not happening is 1 minus the chance that it does."],
          story: ["Amir's little brother wanted the one blue marble out of the bag. \"I'm lucky,\" he said. \"I'll get it.\"", "Amir tipped the bag out. One blue. Three red. Six yellow. \"Ten marbles, and one is blue. That's 1 in 10.\"", "\"So I won't get it?\" \"Nine times out of ten, you won't,\" Amir said. His brother reached in anyway, and pulled out a yellow."],
          steps: ["List everything that could happen.", "Count them. That's the bottom number.", "Count the ones you want. That's the top number.", "Write the fraction, and simplify it.", "To find the chance it doesn't happen, subtract from 1."],
        },
        ask: [
          { q: "A bag has 4 red, 5 green and 1 gold marble. What's the chance of pulling a green one?", options: ["1 in 5", "1 in 2", "1 in 10"], right: 1, why: "5 green out of 10 marbles is one half." },
          { q: "The chance of rain tomorrow is 30%. What's the chance of no rain?", options: ["30%", "50%", "70%"], right: 2, why: "100% − 30% = 70%." },
        ],
      },
      {
        id: "and-or", title: "And, or", minutes: 6,
        ways: {
          plain: ["Two events are independent when one doesn't change the other. A coin doesn't remember its last flip.", "For this AND that, with independent events, multiply. The chance of two heads in a row is ½ × ½ = ¼.", "For this OR that, when they can't both happen, add. The chance of rolling a 1 or a 2 is ⅙ + ⅙ = ⅓. Multiplying makes a chance smaller. Adding makes it bigger."],
          story: ["Lexi flipped five heads in a row at lunch. \"The next one has to be tails,\" said Ben. \"It's due.\" He bet his fries on it.", "\"The coin doesn't know what it did,\" Lexi said. \"It's still half and half.\" She flipped. Heads.", "\"The five in a row was the rare part,\" she said, eating a fry. \"That was 1 in 32. But you bet on one flip.\""],
          steps: ["Ask: does one event change the other?", "If you need both to happen, multiply the chances.", "If either one will do, and they can't both happen, add them.", "Check your answer. AND should be smaller than each part.", "OR should be bigger than each part."],
        },
        ask: [
          { q: "You flip a coin and roll a die. What's the chance of heads AND a 6?", options: ["1 in 12", "1 in 8", "1 in 3"], right: 0, why: "½ × ⅙ = 1 in 12." },
          { q: "A coin lands heads four times in a row. What's the chance of heads on the next flip?", options: ["Less than half, because tails is due", "More than half, because it's on a streak", "One half, the same as always"], right: 2, why: "Each flip is independent. The coin has no memory." },
        ],
      },
      {
        id: "worth", title: "What a bet is worth", minutes: 7,
        ways: {
          plain: ["Expected value is what you'd get on average if you played a game many times. Multiply each prize by its chance, and add them up.", "A game pays $10 one time in 5, and nothing the rest. Its expected value is $10 × ⅕ = $2. If it costs $3 to play, you lose about $1 a game over time.", "That's how lotteries and carnival games are built. The ticket costs more than it's worth on average. Somebody wins, and the game still comes out ahead."],
          story: ["At the fair, a man with a wheel called out, \"Two dollars a spin! Win twenty!\" Sasha watched ten people play. One won.", "She counted the spaces on the wheel: 20 of them, and one said $20. \"So it's $20, one time in 20. That's worth a dollar a spin.\"", "\"And he charges two,\" her dad said. Sasha bought a lemonade with her two dollars. \"This one's a sure thing,\" she said."],
          steps: ["List every prize and its chance.", "Multiply each prize by its chance.", "Add those up. That's the expected value.", "Subtract what it costs to play.", "If the result is below zero, the game wins over time."],
        },
        lab: { ask: "Tap the line you need to work out how many tickets win nothing.", lines: ["A school club sells 200 raffle tickets at $2 each.", "One ticket wins a $100 gift card.", "Ten tickets win a $5 snack pass.", "The club keeps what's left for its trip."], right: 0, why: "You need the total, 200. Take away the 11 winners and 189 win nothing. A ticket is worth (100 + 50) ÷ 200 = 75 cents, and costs $2." },
        ask: [
          { q: "A game pays $12 one time in 4, and nothing otherwise. What's its expected value?", options: ["$12", "$3", "$4"], right: 1, why: "$12 × ¼ = $3." },
          { q: "That game costs $5 to play. What happens if you play it 100 times?", options: ["You lose about $200", "You win about $300", "You break even"], right: 0, why: "You're down $2 a game on average. Over 100 games, that's about $200." },
        ],
      },
      {
        id: "risk", title: "Size up a risk", minutes: 6,
        ways: {
          plain: ["A risk has two parts: how likely it is, and how bad it would be. A small chance of a huge loss can matter more than a big chance of a tiny one.", "That's the idea behind insurance. On average you pay a little more than you get back. What you're buying is not being wiped out by the rare bad day.", "Watch out for the way a risk is told. \"Doubles your risk\" sounds scary. If it went from 1 in a million to 2 in a million, it barely changed. Ask: doubled from what?"],
          story: ["Kai's phone cost $600. The store offered a protection plan for $8 a month. \"It's a waste,\" said his friend. \"Most phones never break.\"", "Kai thought about it differently. \"If it breaks, can I come up with $600?\" He couldn't. Two years of the plan was $192.", "He'd already cracked two screens. He took the plan. His friend, who had savings and had never dropped a phone, didn't. They were both right."],
          steps: ["Ask how likely the bad thing is.", "Ask how much it would cost you.", "Multiply them for the average cost.", "Ask: could I handle the worst case by myself?", "If not, paying a little to cover it can make sense."],
        },
        ask: [
          { q: "A headline says a snack \"doubles your risk\" of a rare illness. What should you ask first?", options: ["Who wrote it?", "Is the snack tasty?", "Doubled from what to what?"], right: 2, why: "Double a tiny number is still tiny. You need the starting risk." },
          { q: "Which loss is insurance most useful for?", options: ["A small loss that happens often", "A huge loss that's rare", "A loss that can never happen"], right: 1, why: "You can pay for small losses yourself. It's the rare, huge one that can wipe you out." },
        ],
      },
    ],
    before: [
      it(1, "A probability of 0 means...", ["It can't happen", "It will happen", "It's a coin flip"], 0, "Zero is impossible. One is certain."),
      it(1, "A coin is flipped. What's the chance of heads?", ["1 in 4", "1 in 2", "1 in 1"], 1, "Two sides, and one of them is heads."),
      it(1, "A die has 6 sides. What's the chance of rolling a 4?", ["4 in 6", "1 in 4", "1 in 6"], 2, "One side out of six shows a 4."),
      it(2, "The chance of a flat tire on a trip is 5%. What's the chance of no flat?", ["95%", "5%", "50%"], 0, "100% − 5% = 95%."),
      it(2, "You flip two coins. What's the chance both are heads?", ["1 in 2", "1 in 4", "1 in 3"], 1, "½ × ½ = ¼."),
      it(2, "A game pays $20 one time in 10, and nothing otherwise. What's a play worth on average?", ["$20", "$10", "$2"], 2, "$20 × 1/10 = $2."),
      it(3, "How much is one raffle ticket worth on average?", ["75 cents", "$2", "$1.50"], 0, "The prizes total $100 + $50 = $150. Spread over 200 tickets, that's 75 cents.", RAFFLE),
      it(3, "How much does the club keep?", ["$400", "$250", "$150"], 1, "It takes in 200 × $2 = $400 and gives out $150 in prizes.", RAFFLE),
      it(3, "A risk goes from 2 in 10,000 to 4 in 10,000. Which headline is fair?", ["\"Risk doubles! Panic!\"", "\"Nothing changed\"", "\"Risk doubles, and it's still very rare\""], 2, "Both parts are true. A fair headline says both."),
    ],
    after: [
      it(1, "A probability of 1 means...", ["It might happen", "It will happen", "It can't happen"], 1, "One is certain."),
      it(1, "Two events are independent when...", ["One doesn't change the other", "They always happen together", "They can never both happen"], 0, "Like two flips of a coin."),
      it(1, "A bag has 10 marbles, and 3 are blue. What's the chance of pulling a blue one?", ["1 in 3", "7 in 10", "3 in 10"], 2, "Three blue out of ten."),
      it(2, "You roll a die. What's the chance of a 5 or a 6?", ["1 in 3", "1 in 36", "1 in 6"], 0, "⅙ + ⅙ = 2 in 6, which is 1 in 3."),
      it(2, "A coin lands tails six times in a row. What's the chance of tails on the next flip?", ["Almost zero", "One half", "Almost certain"], 1, "The coin has no memory. It's still one half."),
      it(2, "A game pays $50 one time in 25, and nothing otherwise. It costs $3. What do you lose per play, on average?", ["$3", "$2", "$1"], 2, "$50 × 1/25 = $2. You pay $3, so you're down $1."),
      it(3, "What's the chance a raffle ticket wins nothing?", ["189 in 200", "11 in 200", "1 in 200"], 0, "200 tickets minus 11 winners leaves 189.", RAFFLE),
      it(3, "Someone buys 10 raffle tickets. About how much do they get back, on average?", ["$20", "$7.50", "$15"], 1, "Each ticket is worth 75 cents on average. Ten of them are worth $7.50, and cost $20.", RAFFLE),
      it(3, "You have no savings. A $900 laptop can be covered for $6 a month. What's the best reason to buy the cover?", ["Laptops always break", "The cover makes money over time", "You couldn't replace it if it broke"], 2, "Insurance costs a little on average. It's worth it when the loss would be too big to handle."),
    ],
  },
  {
    id: "family-code",
    school: "high",
    name: "The Code You Carry",
    bucket: "science",
    line: "Where your traits come from, why siblings differ, and what genes can't decide.",
    standards: [
      { code: "NGSS HS-LS3-1", says: "Explain how DNA and chromosomes pass traits from parents to offspring" },
      { code: "NGSS HS-LS3-2", says: "Explain where inherited differences come from" },
      { code: "NGSS HS-LS3-3", says: "Use probability to explain how traits are spread through a population" },
      { code: "NGSS HS-LS1-1", says: "Explain how DNA holds the instructions for making proteins" },
    ],
    lessons: [
      {
        id: "dna", title: "The instructions", minutes: 6,
        ways: {
          plain: ["Almost every cell in your body holds a full copy of your DNA. DNA is a long molecule that works like a set of instructions.", "A gene is one stretch of DNA with the instructions for one job, most often for building one protein. Proteins do the work in your body: they carry oxygen, digest food and build muscle.", "Your DNA is packed into 46 chromosomes, in 23 pairs. In each pair, one came from your mother and one from your father. So you carry two copies of most genes."],
          story: ["Jada's grandmother kept a recipe box. Hundreds of cards, in two sets: one from her mother's side, and one from her husband's side.", "\"Why two of everything?\" Jada asked, holding up two cards for cornbread. They were almost the same. One used more sugar.", "\"That's you,\" her grandmother said. \"Two boxes of cards. One from your mama, one from your daddy. Most of the cards match. Some don't, and those are the interesting ones.\""],
          steps: ["Start with a cell. Its DNA is in the nucleus.", "The DNA is wound into 46 chromosomes.", "Chromosomes come in 23 pairs, one from each parent.", "A gene is one stretch of a chromosome.", "Most genes hold the instructions for one protein."],
        },
        ask: [
          { q: "What does a gene most often hold the instructions for?", options: ["Building a protein", "Making a new cell wall", "Storing fat"], right: 0, why: "A gene is the recipe. The protein is what gets made." },
          { q: "How many chromosomes did you get from each parent?", options: ["46", "23", "2"], right: 1, why: "You have 46 in 23 pairs. One of each pair came from each parent." },
        ],
      },
      {
        id: "two", title: "Two copies, one result", minutes: 7,
        ways: {
          plain: ["The versions of a gene are called alleles. You get one from each parent. They can match, or they can be different.", "Some alleles are dominant: one copy is enough to show. Others are recessive: they only show when both copies are the recessive one. So a trait can hide for a generation and then turn up.", "A Punnett square lays it out. If both parents carry one dominant and one recessive allele, written Pp, each child has a 1 in 4 chance of pp. That's 3 to 1, on average. Real families don't always match the average."],
          story: ["Both of the pea plants in Mr. Reyes's classroom had purple flowers. So when the class planted their seeds, everybody expected purple.", "Most were. But about one in four came up white. \"Where did white come from?\" asked Tomas. \"Neither parent is white.\"", "Mr. Reyes drew a square with four boxes. \"Each parent was hiding one,\" he said. \"When a seed gets the hidden one from both, there's nothing to cover it up.\""],
          steps: ["Write each parent's two alleles, like Pp.", "Draw a square with four boxes.", "Put one parent's alleles across the top, the other's down the side.", "Fill each box with one from the top and one from the side.", "Count the boxes. Each one is a 1 in 4 chance."],
        },
        lab: { ask: "Tap the line that shows the white gene was hiding in both parents.", lines: ["A plant breeder crosses two pea plants.", "Both have purple flowers.", "Out of 40 seedlings, 31 grow purple flowers and 9 grow white."], right: 2, why: "White seedlings need a white allele from each parent. So both purple parents had to be carrying one. And 9 out of 40 is close to 1 in 4." },
        ask: [
          { q: "Both parents are Pp, and purple (P) is dominant. What's the chance a seedling is white (pp)?", options: ["1 in 2", "3 in 4", "1 in 4"], right: 2, why: "Of the four boxes, PP, Pp, Pp and pp, one is pp." },
          { q: "A recessive trait shows up in a child, but in neither parent. How?", options: ["Each parent carried one hidden copy", "The trait skipped the parents by magic", "It can't happen"], right: 0, why: "Each parent passed on their hidden recessive allele." },
        ],
      },
      {
        id: "differ", title: "Why you're not your brother", minutes: 6,
        ways: {
          plain: ["Siblings have the same parents, but not the same DNA. Each time a parent makes an egg or a sperm cell, it gets only one chromosome from each of the 23 pairs, picked by chance.", "With 23 pairs, that's more than 8 million possible mixes from one parent. And before that happens, the paired chromosomes trade pieces, which shuffles things even more.", "Now and then, a copying mistake changes the DNA. That's a mutation. Most do nothing. Some cause harm. A few turn out to help. Mutation is where new alleles come from in the first place."],
          story: ["The twins next door looked nothing alike. One was tall with their mom's dimples. The other was short with their dad's chin.", "\"How are you two even related?\" Luis asked. The tall one shrugged. \"Mom says it's like dealing cards. Same two decks, different hands.\"", "\"Identical twins start from one egg, so they get the same hand,\" said the short one. \"We came from two. I got the chin. I'd have traded.\""],
          steps: ["Each parent has 23 pairs of chromosomes.", "Paired chromosomes trade pieces before they split up.", "Each egg or sperm cell gets one from each pair, by chance.", "One egg and one sperm join. That mix is new.", "So every child gets a different half from each parent."],
        },
        ask: [
          { q: "Why do two siblings look different?", options: ["They have different parents", "Each got a different mix of each parent's chromosomes", "One of them has more DNA"], right: 1, why: "Each egg and sperm cell holds a different random half." },
          { q: "What is a mutation?", options: ["A change in the DNA", "A trait you learn", "A kind of protein"], right: 0, why: "It's a change in the instructions. Most have no effect at all." },
        ],
      },
      {
        id: "more", title: "More than your genes", minutes: 6,
        ways: {
          plain: ["Most traits aren't run by one gene. Height is shaped by many genes working together, and also by what you eat as you grow. Genes set a range. Your life decides where in it you land.", "Some genes do more than one thing. Sickle cell disease happens when a person gets two copies of one allele. People with only one copy are usually healthy, and they get some protection from malaria. That's why the allele is more common in families from places where malaria is.", "So a gene isn't simply good or bad, and your DNA isn't your whole story. Sleep, food, practice and the people around you all shape what the instructions turn into."],
          story: ["Coach measured the team every fall. Devon was always the shortest, and his dad was short too. \"It's in my genes,\" he said. \"Nothing I can do.\"", "His biology teacher heard him. \"Your genes give you a range,\" she said. \"Your grandfather grew up without enough to eat. Your dad ate better, and he's three inches taller.\"", "Devon didn't end up tall. But he stopped skipping breakfast, and he stopped saying \"nothing I can do\" about most things."],
          steps: ["Ask: is this trait from one gene or many?", "Most are from many, like height and skin color.", "Ask what else shapes it: food, sleep, sun, practice.", "Think of genes as a range, not a single number.", "Be careful with any claim that one gene decides who you are."],
        },
        ask: [
          { q: "What decides how tall a person grows?", options: ["One gene from the father", "Only what they eat", "Many genes, plus things like nutrition"], right: 2, why: "Many genes set a range, and how you grow up affects where you land in it." },
          { q: "A person carries one copy of the sickle cell allele. What's usually true?", options: ["They have sickle cell disease", "They're healthy, with some protection from malaria", "They can't pass it on"], right: 1, why: "The disease takes two copies. One copy gives some protection from malaria, and it can be passed on." },
        ],
      },
    ],
    before: [
      it(1, "Where is most of a cell's DNA kept?", ["In the nucleus", "In the cell wall", "In the blood"], 0, "The nucleus holds the chromosomes."),
      it(1, "What is a gene?", ["A kind of cell", "A stretch of DNA with instructions for one job", "A type of germ"], 1, "Most genes are the recipe for one protein."),
      it(1, "Who do your chromosomes come from?", ["Only your mother", "Only your father", "Half from each parent"], 2, "23 from each, making 23 pairs."),
      it(2, "A dominant allele...", ["Shows even with only one copy", "Only shows with two copies", "Never shows"], 0, "One copy is enough. A recessive one needs two."),
      it(2, "Both parents are Pp. What's the chance a child is pp?", ["1 in 2", "1 in 4", "None"], 1, "Of the four boxes in the square, one is pp."),
      it(2, "Why aren't siblings identical, unless they're identical twins?", ["They're born in different years", "They eat different food", "Each got a different random half from each parent"], 2, "Every egg and sperm cell carries a different mix."),
      it(3, "What do the 9 white seedlings prove?", ["Both parents carried a hidden white allele", "The seeds got mixed up", "White is dominant"], 0, "A white seedling needs one white allele from each parent.", PEAS),
      it(3, "About how many of the 40 seedlings would you expect to be white?", ["20", "10", "None"], 1, "One in four of 40 is 10. The breeder got 9, which is close.", PEAS),
      it(3, "A headline says scientists found \"the gene for height.\" What's wrong with it?", ["Height isn't inherited at all", "Genes don't exist", "Height comes from many genes, plus nutrition"], 2, "No single gene decides it."),
    ],
    after: [
      it(1, "How many chromosomes do humans have?", ["23", "46", "100"], 1, "46, in 23 pairs."),
      it(1, "What do proteins do?", ["Most of the work in your body", "Nothing", "They store your DNA"], 0, "They carry oxygen, digest food, build muscle and much more."),
      it(1, "What are the different versions of a gene called?", ["Cells", "Proteins", "Alleles"], 2, "You get one allele from each parent."),
      it(2, "A recessive trait shows when a person has...", ["Two recessive alleles", "One recessive allele", "No alleles"], 0, "With one dominant allele there, the recessive one stays hidden."),
      it(2, "One parent is PP and the other is pp. What will their children be?", ["All pp", "All Pp", "Half PP, half pp"], 1, "Each child gets a P from one parent and a p from the other."),
      it(2, "Where do new alleles come from in the first place?", ["Diet", "Exercise", "Mutations"], 2, "A mutation is a change in the DNA. Most do nothing."),
      it(3, "Why isn't the result exactly 30 purple and 10 white?", ["Chance. 3 to 1 is an average, like coin flips", "The breeder counted wrong", "Purple is getting stronger"], 0, "Each seedling is its own 1 in 4 chance. Small groups rarely hit the average exactly.", PEAS),
      it(3, "Both parents carry one sickle cell allele and are healthy. What's the chance a child has sickle cell disease?", ["None", "1 in 4", "All of them will"], 1, "The disease takes two copies, and that's one box in four."),
      it(3, "Identical twins have the same DNA, but one is an inch taller. What's the best explanation?", ["One has more genes", "It's impossible", "Things like food, illness and sleep also shape height"], 2, "Genes set a range. Life decides where in it you land."),
    ],
  },
  {
    id: "who-wants-what",
    school: "high",
    name: "Who's Talking, and What Do They Want?",
    bucket: "words",
    line: "See how ads, speeches and posts try to move you. Then use it yourself, fairly.",
    standards: [
      { code: "CCSS RI.9-10.6", says: "Work out an author's point of view and how they use language to push it" },
      { code: "CCSS RI.9-10.4", says: "Work out how word choice shapes meaning and tone" },
      { code: "CCSS RI.9-10.5", says: "Look at how an author builds and orders their claims" },
      { code: "CCSS SL.9-10.3", says: "Judge a speaker's point of view, reasoning and use of evidence" },
    ],
    lessons: [
      {
        id: "three", title: "Three ways to move you", minutes: 6,
        ways: {
          plain: ["There are three old ways to persuade somebody. They have Greek names, and you already know all three.", "Ethos is trust: believe me because of who I am. Pathos is feeling: believe me because of how this makes you feel. Logos is reasoning: believe me because of the facts and the logic.", "Good writers use all three. None of them is cheating. It becomes a problem when one is used to cover for another being missing, like a lot of feeling with no facts behind it."],
          story: ["Three kids asked the principal for a later start time. The first said, \"I'm student body president, and I've talked to every grade.\" The principal nodded.", "The second said, \"My little sister cries from being tired on the bus.\" The principal looked sad.", "The third put down one page. \"Schools that moved to 8:30 saw fewer tardies. Here's the district's count.\" The principal picked it up. \"Come back together,\" she said. \"The three of you are one good argument.\""],
          steps: ["Read the piece once.", "Mark where it says \"trust me.\" That's ethos.", "Mark where it goes for a feeling. That's pathos.", "Mark where it gives a fact or a reason. That's logos.", "Ask which one is doing most of the work, and which one is missing."],
        },
        lab: { ask: "Tap the line that leans on feeling the most.", lines: ["Nine out of ten pro runners we asked wear Bolt shoes.", "Doctor-designed foam returns 12% more energy in lab tests.", "Only 500 pairs left.", "Don't let your team down."], right: 3, why: "It doesn't say anything about the shoe. It goes straight for guilt. That's pathos, with nothing behind it." },
        ask: [
          { q: "\"As a nurse for 20 years, I can tell you this works.\" Which appeal is that?", options: ["Ethos, trust", "Pathos, feeling", "Logos, reasoning"], right: 0, why: "It asks you to believe it because of who's talking." },
          { q: "\"In a count of 400 students, 62% said they skip breakfast.\" Which appeal is that?", options: ["Ethos, trust", "Pathos, feeling", "Logos, reasoning"], right: 2, why: "It's a number you could check." },
        ],
      },
      {
        id: "words", title: "Loaded words", minutes: 6,
        ways: {
          plain: ["Two words can point at the same thing and feel completely different. A crowd, a mob. Thrifty, cheap. A plan, a scheme.", "What a word literally means is its denotation. The feeling it carries is its connotation. Writers pick words for the feeling, and the feeling does a lot of arguing without making an argument.", "To catch it, swap the word for a plain one and see if the sentence still pushes you. If the push is gone, it was coming from the word."],
          story: ["Two news sites covered the same city meeting. One said, \"Residents voiced concerns about the plan.\" The other said, \"Angry locals slammed the scheme.\"", "Ravi showed both to his aunt. \"Which one's true?\" \"Were people there?\" she asked. \"Did they not like it? Then both.\"", "\"So what's different?\" \"What they want you to feel about it,\" she said. \"Read the first one for what happened. Read the second one to learn about the writer.\""],
          steps: ["Circle the words that carry a feeling.", "Ask what plain word could go there.", "Swap it in, and read the sentence again.", "Notice what changed.", "Ask why the writer wanted the feeling."],
        },
        ask: [
          { q: "Which word makes the same group sound most dangerous?", options: ["A gathering", "A mob", "A crowd"], right: 1, why: "All three mean many people. Only \"mob\" brings a threat with it." },
          { q: "\"The senator admitted the bill needs work.\" What does \"admitted\" suggest?", options: ["That she was hiding something", "That she was proud", "Nothing. It's neutral"], right: 0, why: "\"Said\" would be neutral. \"Admitted\" hints that it was a secret or a fault." },
        ],
      },
      {
        id: "left-out", title: "What's left out", minutes: 6,
        ways: {
          plain: ["What a piece leaves out can push you as hard as what it says. \"Nine out of ten runners we asked\" leaves out who they asked, and how they were picked.", "Watch for a few common moves. A number with no total behind it. \"Up to 50% off,\" where one item is. \"Studies show,\" with no study named. A before and after with no word about what else changed.", "The fix is to ask the question the piece is hoping you won't. Compared to what? Out of how many? Says who? Who paid for this?"],
          story: ["The poster in the gym said, \"Members lose up to 30 pounds!\" Under it was a photo of a very happy man.", "\"Up to,\" said Carmen, tapping the words. \"So one guy lost 30. What about everybody else?\"", "The trainer laughed. \"Most people lose about four.\" \"That's fine,\" Carmen said. \"Four is fine. But put four on the poster.\""],
          steps: ["Find the big claim.", "Ask: compared to what?", "Ask: out of how many?", "Ask: says who, and who paid?", "If the piece can't answer, hold off on believing it."],
        },
        ask: [
          { q: "\"Up to 70% off everything!\" What's the most this promises?", options: ["Everything is 70% off", "At least one thing is 70% off", "Most things are half price"], right: 1, why: "\"Up to\" only has to be true for one item." },
          { q: "\"Studies show our drink improves focus.\" What's the best question?", options: ["Does it taste good?", "What color is it?", "Which studies, and who paid for them?"], right: 2, why: "With no study named, there's nothing to check." },
        ],
      },
      {
        id: "fair", title: "Persuade, fairly", minutes: 7,
        ways: {
          plain: ["Knowing the moves lets you use them well. Persuading isn't tricking. The difference is whether what you say holds up when somebody checks.", "A fair piece gives a reason to trust you that's true. It uses feeling that fits the facts. It gives numbers with their totals and where they came from. And it says what it's asking for, plainly.", "Then try the flip test. If the other side used your exact move on you, would you call it fair? If not, cut it."],
          story: ["Malia had two minutes at the city meeting to ask for a stop sign. Her first draft opened, \"Anyone who votes no doesn't care if kids die.\"", "Her neighbor read it. \"If they said that about you, would you listen?\" Malia crossed it out.", "The new one said how long she'd lived there, how many crashes there had been, and what a sign costs. It ended, \"Nobody should have to be brave to get to school.\" It was still full of feeling, and every word of it was true."],
          steps: ["Say why you're somebody to listen to, truthfully.", "Give your strongest fact, with where it's from.", "Add one feeling that the facts have earned.", "Say exactly what you're asking for.", "Run the flip test. Cut what fails."],
        },
        ask: [
          { q: "What's the flip test?", options: ["Reading your piece backward", "Asking if your move would be fair if it was used on you", "Flipping a coin to pick a side"], right: 1, why: "If you'd call it a cheap shot from the other side, it's one from you too." },
          { q: "Which line persuades fairly?", options: ["\"There were six crashes at this corner last year, by the city's count.\"", "\"Only a monster would vote no.\"", "\"Everybody knows this corner is deadly.\""], right: 0, why: "It's a number with a source. The others are an attack and a claim nobody can check." },
        ],
      },
    ],
    before: [
      it(1, "What does it mean to persuade somebody?", ["To get them to agree or act", "To tell them a story", "To ask them a question"], 0, "Ads, speeches and essays all try to do it."),
      it(1, "Which one is a fact you could check?", ["\"This is the best phone ever\"", "\"This phone weighs 6 ounces\"", "\"You'll love this phone\""], 1, "You could put it on a scale."),
      it(1, "An ad shows a sad puppy to get you to give money. What is it using?", ["Numbers", "A rule", "Feeling"], 2, "It's going for your heart."),
      it(2, "\"Trust me, I'm a doctor.\" Which appeal is that?", ["Ethos, trust", "Pathos, feeling", "Logos, reasoning"], 0, "It leans on who's talking."),
      it(2, "Which word makes a person sound worse?", ["Careful with money", "Stingy", "Thrifty"], 1, "All three mean about the same. \"Stingy\" carries blame."),
      it(2, "\"Up to 50% off!\" How many items have to be 50% off for that to be true?", ["All of them", "Half of them", "Only one"], 2, "\"Up to\" is a ceiling. It promises very little."),
      it(3, "Which line in the ad gives a number from a test?", ["\"Doctor-designed foam returns 12% more energy in lab tests\"", "\"Don't let your team down\"", "\"Only 500 pairs left\""], 0, "It's the only line with a measured result. You'd still want to know: 12% more than what?", AD),
      it(3, "\"Nine out of ten pro runners we asked.\" What's left out?", ["The name of the shoe", "How many they asked, and how they picked them", "The price"], 1, "If they asked ten runners they sponsor, it tells you nothing.", AD),
      it(3, "What is \"Only 500 pairs left\" trying to make you do?", ["Check the facts", "Compare prices", "Buy fast, before you think"], 2, "Hurry is a feeling. It tells you nothing about the shoe.", AD),
    ],
    after: [
      it(1, "What are the three appeals?", ["Who, what and when", "Trust, feeling and reasoning", "Start, middle and end"], 1, "Ethos, pathos and logos."),
      it(1, "The feeling a word carries is called its...", ["Connotation", "Spelling", "Length"], 0, "\"Crowd\" and \"mob\" mean about the same, and feel different."),
      it(1, "\"Studies show.\" What's missing?", ["A feeling", "A picture", "Which studies"], 2, "With none named, you can't check."),
      it(2, "\"Picture your grandmother, alone and cold.\" Which appeal is that?", ["Ethos, trust", "Logos, reasoning", "Pathos, feeling"], 2, "It's built to make you feel something."),
      it(2, "\"The mayor claims crime is down.\" What does \"claims\" do?", ["It hints that it might not be true", "It proves she's right", "Nothing"], 0, "\"Says\" would be neutral. \"Claims\" plants a doubt."),
      it(2, "A poster says, \"Members lose up to 30 pounds!\" What would be more honest?", ["\"Members lose weight!\"", "\"Most members lose about 4 pounds\"", "\"Lose 30 pounds or more!\""], 1, "It tells you what usually happens."),
      it(3, "Where does the speaker build trust?", ["\"I've lived on Maple Street for eleven years\"", "\"A stop sign costs less than one ambulance ride\"", "\"There were six crashes there\""], 0, "She knows the corner because she lives there and walks it. That's ethos.", SPEECH),
      it(3, "Which line is reasoning with a number behind it?", ["\"Nobody should have to be brave to get to school\"", "\"I walk my kids across that corner every morning\"", "\"The city's own count shows 900 cars an hour\""], 2, "It's a count, and she says where it's from.", SPEECH),
      it(3, "\"Nobody should have to be brave to get to school.\" Why is that feeling fair to use?", ["Feelings are always fair", "The crash count backs it up", "It's short"], 1, "The feeling fits the facts she gave. That's the difference between moving people and tricking them.", SPEECH),
    ],
  },
  {
    id: "good-call",
    school: "high",
    name: "Make the Call",
    bucket: "mind",
    line: "Slow a big decision down, see the traps, and choose like it's your life. It is.",
    standards: [
      { code: "NHES 5", says: "Use decision-making skills to look after your health" },
      { code: "NHES 2", says: "Look at how family, friends, media and other things shape what you do" },
      { code: "NHES 6", says: "Set a goal and make a plan to reach it" },
      { code: "NHES 4", says: "Use communication skills to avoid risks, including saying no" },
    ],
    lessons: [
      {
        id: "slow", title: "Fast brain, slow brain", minutes: 6,
        ways: {
          plain: ["You have two ways of deciding. One is fast: a gut reaction, right now, with no effort. The other is slow: you stop, think it through and compare.", "Fast is fine for small things, like what to eat. It gets into trouble with big things, because it grabs whatever feels good this minute.", "The skill is knowing when to switch. If a choice is hard to undo, costs a lot, or could hurt somebody, slow down. Even ten seconds helps. Sleeping on it helps more."],
          story: ["At 11 at night, Eli had a long angry text typed out to his best friend. His thumb was over the arrow.", "His older sister looked over his shoulder. \"Can you un-send it?\" \"No.\" \"Then it's a slow one. Put the phone in the kitchen.\"", "In the morning he read it again. He deleted most of it and sent two lines. They were talking again by lunch."],
          steps: ["Notice you're about to decide.", "Ask: can I undo this?", "Ask: what does it cost if I'm wrong?", "If it's big, stop. Wait ten seconds, or a night.", "Then decide with the slow brain."],
        },
        ask: [
          { q: "Which choice most needs your slow brain?", options: ["Which socks to wear", "What to have for a snack", "Whether to quit the team"], right: 2, why: "It's hard to undo and it matters. The other two are fine to decide fast." },
          { q: "You're furious, and about to post something. What's the best first move?", options: ["Wait, and read it again later", "Post it fast, before you change your mind", "Add more to it"], right: 0, why: "A post is hard to take back. Anger fades, and the post stays." },
        ],
      },
      {
        id: "weigh", title: "Lay it out", minutes: 7,
        ways: {
          plain: ["For a big choice, get it out of your head and onto paper. List your real options. There are almost always more than two.", "For each one, write what you gain and what it costs, counting time as well as money. A job that pays $3 more an hour isn't better if the bus eats the difference and two hours of your day.", "Then ask what matters most to you here: money, time, learning something, being with friends. The best option on paper is the one that fits what you care about."],
          story: ["Ty had two job offers and was about to take the warehouse. \"Twenty an hour beats seventeen,\" he said. \"Easy.\"", "His uncle handed him a pen. Pool: $340 a week, ten-minute walk. Warehouse: $400 a week, minus $25 for the bus, and ten hours a week riding it.", "\"So it's $35 more, for ten extra hours,\" Ty said slowly. \"That's $3.50 an hour to sit on a bus.\" He still thought about his friends at the warehouse. But now he knew what that would cost him."],
          steps: ["Write down every real option, including ones you skipped.", "For each one, list what you gain.", "For each one, list what it costs, in money and in time.", "Circle what matters most to you in this choice.", "Pick the option that fits it best."],
        },
        lab: { ask: "Tap the line that isn't about money or time, but still belongs in the decision.", lines: ["The pool pays $17 an hour for 20 hours a week, and it's a 10-minute walk.", "The warehouse pays $20 an hour for 20 hours a week.", "The bus costs $5 a day, five days a week, and takes an hour each way.", "Ty's friends all work at the warehouse."], right: 3, why: "Being with friends is a real thing to weigh. Laying it all out doesn't mean only counting dollars. It means seeing what you're trading." },
        ask: [
          { q: "Job A pays $300 a week with no travel cost. Job B pays $340 a week, with $50 a week in bus fare. Which leaves you with more?", options: ["Job B, by $40", "Job A, by $10", "They're the same"], right: 1, why: "Job B leaves 340 − 50 = $290. Job A leaves $300." },
          { q: "Why write a big decision down?", options: ["So you can see every option and what each costs", "So you can show it off", "Because writing is always slower"], right: 0, why: "In your head, you compare one or two things. On paper, you can see all of it." },
        ],
      },
      {
        id: "traps", title: "Three traps", minutes: 6,
        ways: {
          plain: ["Your brain has habits that steer you wrong. Three are worth knowing by name.", "Sunk cost: \"I've already put so much in, I can't stop now.\" What you've spent is gone either way. The only question is what's best from here. Right now: a small reward today looks bigger than a large one later. And the crowd: when everybody around you is doing it, it feels safe, whether it is or not.", "Naming the trap is half of getting out of it. \"That's sunk cost talking\" is a useful thing to say to yourself."],
          story: ["Noor was two years into trumpet and hated it. \"I can't quit,\" she told her dad. \"I'd be wasting two years.\"", "\"Are the two years coming back if you stay?\" he asked. She thought about it. \"No.\"", "\"Then they're not part of it. Do you want to play trumpet for the next two?\" She switched to drums. The two years weren't wasted, either. She could already read music."],
          steps: ["Stuck on what you've already spent? That's sunk cost. Look forward.", "Grabbing the thing in front of you? Picture next month.", "Going along because everybody is? Ask what you'd do alone.", "Name the trap out loud.", "Then decide again."],
        },
        ask: [
          { q: "\"I've watched four seasons of this show and I hate it, so I have to finish.\" What trap is that?", options: ["The crowd", "Right now", "Sunk cost"], right: 2, why: "The four seasons are gone either way. The question is whether the next one is worth your time." },
          { q: "Everybody in the car says the driver is fine to drive, and you're not sure. What's the trap?", options: ["Sunk cost", "The crowd", "Right now"], right: 1, why: "A group agreeing doesn't make something safe. Trust your own read, and get another ride." },
        ],
      },
      {
        id: "say", title: "Say it out loud", minutes: 6,
        ways: {
          plain: ["A decision isn't finished until you can say it to somebody. That's the hard part, most of all when the people around you want you to pick something else.", "Keep it short and plain. \"No, I'm good.\" \"I'm heading home.\" You don't owe a debate. If they push, say the same words again. Have a way out ready: a ride you can call, or a text to a parent that means \"come get me.\"", "For big calls, like school, money or your health, talk it over first with an adult you trust. That isn't handing the decision away. It's getting a second slow brain to look at it."],
          story: ["At the party, somebody handed Jordan a cup. \"Everybody's doing it. Don't be weird.\"", "Jordan had decided before he got there. \"Nah, I'm good,\" he said, and held onto his soda. They pushed once more. \"I'm good,\" he said again, in the same voice.", "They moved on. Later he texted his mom a single letter, their signal. She called with a made-up reason he had to come home. Nobody at the party thought twice about it."],
          steps: ["Decide before you're in the moment, if you can.", "Pick your words. Keep them short.", "Say them. Don't explain.", "If pushed, say the same words again.", "Have a way to leave, and use it."],
        },
        ask: [
          { q: "Someone keeps pushing after you've said no. What works best?", options: ["Say the same short thing again", "Give a longer and longer explanation", "Give in so they stop"], right: 0, why: "A long explanation gives them something to argue with. A calm repeat doesn't." },
          { q: "You have to decide which classes to take next year. Who's a good person to talk it over with?", options: ["Nobody. It's your choice", "Whoever texts back first", "A counselor or another adult you trust"], right: 2, why: "It's still your decision. A second person helps you see what you missed." },
        ],
      },
    ],
    before: [
      it(1, "Which choice is hardest to undo?", ["Posting something online", "Picking a seat", "Choosing a snack"], 0, "Once it's out there, you can't fully take it back."),
      it(1, "What's a good first move before a big decision?", ["Decide as fast as you can", "Slow down", "Ask nobody"], 1, "Big choices need the slow brain."),
      it(1, "A group all wants to do something risky. Does that make it safe?", ["Yes, if it's a big group", "Yes, if they're your friends", "No"], 2, "A crowd agreeing doesn't change the risk."),
      it(2, "You've paid $40 for a class you now dislike. What should decide whether you keep going?", ["Whether the rest of it is worth your time", "The $40 you already paid", "What your friends paid"], 0, "The $40 is gone either way."),
      it(2, "Job A pays $200 a week. Job B pays $230, but costs $40 a week to get to. Which leaves more?", ["Job B", "Job A", "They're the same"], 1, "Job B leaves 230 − 40 = $190."),
      it(2, "Somebody pushes you after you've said no. What's the best reply?", ["A long list of reasons", "\"Okay, fine\"", "The same short no, again"], 2, "You don't owe a debate."),
      it(3, "After bus fare, how much more does the warehouse pay each week?", ["$35", "$60", "$25"], 0, "The warehouse pays $400, minus $25 for the bus, which is $375. The pool pays $340.", JOBS),
      it(3, "How many extra hours a week does the warehouse take, counting the bus?", ["2 hours", "10 hours", "5 hours"], 1, "An hour each way is two hours a day, five days a week.", JOBS),
      it(3, "\"My friends all work there\" should...", ["Decide it by itself", "Be ignored, since it's not about money", "Be weighed along with the money and the time"], 2, "It's a real thing to care about. Lay it next to what it costs.", JOBS),
    ],
    after: [
      it(1, "When should you switch to your slow brain?", ["For every choice, all day", "When a choice is big or hard to undo", "Never"], 1, "Small choices can go fast. Big ones can't."),
      it(1, "What is a sunk cost?", ["Something you already spent and can't get back", "A cost that's hidden", "A discount"], 0, "It's gone either way, so it shouldn't steer what you do next."),
      it(1, "Why write a big decision down?", ["To make it take longer", "To show your friends", "To see all your options and what each costs"], 2, "Paper holds more than your head does."),
      it(2, "You'd take $20 today over $40 next month, though you don't need money today. Which trap is that?", ["The crowd", "Sunk cost", "Right now"], 2, "The reward in front of you looks bigger than it is."),
      it(2, "\"I've already driven halfway to a place I don't want to go, so I have to keep going.\" What's the better question?", ["What's best from here?", "How far have I come?", "Who told me to go?"], 0, "The half you've driven is spent either way."),
      it(2, "You've decided to leave a party. Your friends want you to stay. What works best?", ["Explain for ten minutes", "\"I'm heading home,\" and go", "Stay and be miserable"], 1, "Short, plain and then do it."),
      it(3, "What's the extra pay at the warehouse worth per extra hour?", ["$3.50 an hour", "$20 an hour", "$35 an hour"], 0, "$35 more a week, for 10 more hours a week.", JOBS),
      it(3, "Ty takes the warehouse job to be with his friends, knowing the numbers. Was that a bad decision?", ["Yes. Money should always win", "Yes. Friends never matter", "No. He weighed it and chose what matters to him"], 2, "A good decision is one you made with your eyes open.", JOBS),
      it(3, "Which of these is a way out you set up ahead of time?", ["Hoping it goes fine", "A text to a parent that means \"come get me\"", "Staying close to the door"], 1, "You plan it when you're calm, so it's there when you need it."),
    ],
  },
];
