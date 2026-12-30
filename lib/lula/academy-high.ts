// The two high school courses. Same shape and rules as academy.ts.
// Tax and pay facts are the federal basics (Social Security 6.2%, Medicare
// 1.45%, time and a half past 40 hours for covered workers) and don't lean on
// numbers that change every year.

import type { AcademyCourse, Item } from "./academy";

const it = (lv: 1 | 2 | 3, q: string, options: string[], right: number, why: string, read?: string): Item => ({ lv, q, options, right, why, read });

const CAFE = "A new study says teens who eat breakfast get better grades. Researchers asked 412 students at one school how often they eat breakfast and compared it with their grades. Students who ate breakfast most days had grades about half a letter higher. The school's principal said the cafeteria should open an hour earlier so that everybody's grades go up.";
const PARK = "The city should keep the park lights on until eleven. Last summer the lights stayed on late for six weeks as a test, and the rec league added four night games a week. A survey of 300 households near the park, picked at random, found 71% in favor. Some neighbors worry about noise, and two complaints were filed during the test. Besides, only boring people go to bed at nine.";

export const HIGH: AcademyCourse[] = [
  {
    id: "paycheck",
    school: "high",
    name: "Your First Paycheck",
    bucket: "math",
    line: "Where the money goes, what overtime is worth, and what borrowing really costs.",
    standards: [
      { code: "CCSS HSN-Q.A.1", says: "Use units to understand problems and guide the solution" },
      { code: "CCSS HSA-CED.A.1", says: "Create equations and inequalities in one variable and use them to solve problems" },
      { code: "CCSS HSF-LE.A.1c", says: "Recognize when a quantity grows or shrinks by a constant percent" },
    ],
    lessons: [
      {
        id: "stub", title: "Read the stub", minutes: 6,
        ways: {
          plain: ["Gross pay is what you earned. Net pay is what lands in your account. The gap between them is mostly taxes.", "Two come out of almost every paycheck: 6.2% for Social Security and 1.45% for Medicare. Together that's 7.65%. Federal income tax is held back too, and so is state tax in most states. How much depends on what you earn and what you put on your W-4 form.", "Say you work 20 hours at $18. Gross is $360. Social Security and Medicare take 7.65%, which is $27.54. Plan with the net number, never the gross."],
          story: ["Dev did the math on the bus. Twenty hours at $18 an hour: $360. He'd already picked the shoes.", "The deposit said $318.19. He figured somebody had made a mistake, so he brought the stub to his aunt. She ran her finger down the lines. Social Security, $22.32. Medicare, $5.22. Federal and state tax, $14.27.", "\"Nobody took it,\" she said. \"It was never all yours to spend.\" Dev wrote two numbers in his phone that night, one called earned and one called real."],
          steps: ["Multiply hours by hourly pay. That's gross.", "Multiply gross by 0.0765. That's Social Security plus Medicare.", "Find the income tax lines on the stub.", "Subtract all of it from gross. That's net.", "Check your net against the deposit. If they don't match, ask."],
        },
        ask: [
          { q: "You work 15 hours at $20. How much goes to Social Security and Medicare together, at 7.65%?", options: ["$22.95", "$7.65", "$30.00"], right: 0, why: "15 × $20 = $300, and 300 × 0.0765 = $22.95." },
          { q: "You're planning what you can spend each month. Which number do you use?", options: ["Gross pay", "Net pay", "Your hourly rate"], right: 1, why: "Net is the money you'll have." },
        ],
      },
      {
        id: "hours", title: "Hours that count", minutes: 6,
        ways: {
          plain: ["Under federal law, most hourly workers get at least time and a half for every hour past 40 in a week. Time and a half means your rate times 1.5.", "Work 45 hours at $20. The first 40 pay $800. The other 5 pay $30 each, so $150. That's $950.", "Some states add more. In California, most workers also earn overtime past 8 hours in one day. Keep your own record of when you start and stop, and check it against your stub."],
          story: ["Lena covered two extra shifts and ended the week at 46 hours. She makes $18.", "Her stub showed 46 × $18, which is $828. It looked right, and big. But her cousin asked, \"Where's your overtime?\" They redid it. Forty hours at $18 is $720. Six hours at $27 is $162. That's $882.", "Lena had her hours written down in a notebook. She showed her manager, politely, with the math. The missing $54 was in her next check."],
          steps: ["Add up your hours for the week.", "Take away 40. What's left is overtime.", "Multiply 40 by your rate.", "Multiply the overtime hours by your rate times 1.5.", "Add the two together, and compare with your stub."],
        },
        ask: [
          { q: "You make $16 an hour and work 44 hours in one week. What's your gross pay with overtime past 40?", options: ["$704", "$736", "$1,056"], right: 1, why: "40 × 16 = 640. 4 × 24 = 96. Together, $736." },
          { q: "Your stub is short some hours. What helps most?", options: ["Your own record of start and stop times", "Being sure you're right", "Waiting until next month"], right: 0, why: "Written times turn an argument into arithmetic." },
        ],
      },
      {
        id: "plan", title: "Give it a job", minutes: 6,
        ways: {
          plain: ["A budget is deciding before the money shows up. A common place to start is 50, 30, 20: half for needs, 30% for wants, 20% for saving. It's a starting point, not a law. If you help with rent at home, yours will look different.", "Goals turn into equations. You want $480 for a laptop and can save $40 a week. 40w = 480, so w = 12 weeks.", "Already have $120? Then 40w + 120 = 480, and w = 9."],
          story: ["Marcus and his sister both wanted $480 laptops, and both had $40 a week to save.", "Marcus saved what was left on Sunday night. Some weeks that was $40. Most weeks it was $6. His sister moved $40 the minute she got paid, and lived on the rest.", "Twelve weeks later she was typing on hers. She hadn't earned more. She'd just gone first."],
          steps: ["Write down your net pay for a month.", "List what you have to pay. Those are needs.", "Pick a goal and its price.", "Write it as an equation: savings per week × weeks + what you have = price.", "Solve for weeks. Too long? Change one number and try again."],
        },
        ask: [
          { q: "You have $90 and save $35 a week. A trip costs $300. Which equation finds the number of weeks?", options: ["35w = 390", "35w + 90 = 300", "90w + 35 = 300"], right: 1, why: "What you save each week, plus what you have, equals the price." },
          { q: "Solve it: 35w + 90 = 300", options: ["6 weeks", "9 weeks", "11 weeks"], right: 0, why: "300 − 90 = 210, and 210 ÷ 35 = 6." },
        ],
      },
      {
        id: "borrow", title: "What borrowing costs", minutes: 7,
        ways: {
          plain: ["Interest is rent on money. A credit card with a 24% yearly rate charges about 2% a month on what you still owe.", "Owe $500, and the first month costs about $10. Pay $25 and only $15 of it shrinks the debt. Pay the whole balance by the due date and most cards charge no interest on what you bought.", "The same math can work for you. Put $1,000 in savings at 5% a year. After one year you have $1,050. After two, $1,102.50, because the second year pays interest on the first year's $50."],
          story: ["Tia bought a $500 phone on a card and paid $25 a month. She did it in her head: 500 ÷ 25, so twenty months.", "At month twenty she still owed money. Her uncle drew it for her. \"The first month, $10 was interest. Only $15 paid for the phone.\" It took 26 months. She paid about $145 more than the price tag.", "She set the next card to pay itself off in full every month."],
          steps: ["Find the yearly rate, called the APR.", "Divide by 12 for a rough monthly rate.", "Multiply that by what you owe. That's this month's interest.", "Subtract it from your payment. What's left is how much your debt shrinks.", "If that number is tiny, pay more or stop adding to it."],
        },
        ask: [
          { q: "You owe $800 at 24% a year, about 2% a month. You pay $40. How much does the debt shrink the first month?", options: ["$40", "$24", "$16"], right: 1, why: "2% of 800 is $16 in interest. 40 − 16 = $24." },
          { q: "$2,000 earns 5% a year. How much is there after two years?", options: ["$2,200", "$2,205", "$2,100"], right: 1, why: "2,000 × 1.05 = 2,100, and 2,100 × 1.05 = 2,205." },
        ],
      },
    ],
    before: [
      it(1, "What's net pay?", ["What you earned before anything comes out", "What you take home", "A bonus"], 1, "Net is what's left after taxes and anything else is taken out."),
      it(1, "You make $15 an hour and work 10 hours. What's your gross pay?", ["$25", "$150", "$1,500"], 1, "15 × 10 = 150."),
      it(1, "What is interest on a loan?", ["What you pay to borrow", "A gift from the bank", "The price tag"], 0, "It's the cost of using somebody else's money."),
      it(2, "Gross pay is $400. 7.65% comes out for Social Security and Medicare. How much is that?", ["$7.65", "$30.60", "$76.50"], 1, "400 × 0.0765 = 30.60."),
      it(2, "You make $20 an hour. What's time and a half?", ["$20.50", "$30", "$40"], 1, "20 × 1.5 = 30."),
      it(2, "You save $25 a week. How long until you have $200?", ["8 weeks", "10 weeks", "25 weeks"], 0, "200 ÷ 25 = 8."),
      it(3, "You make $18 and work 43 hours in one week, with overtime past 40. What's your gross pay?", ["$774", "$801", "$1,161"], 1, "40 × 18 = 720, and 3 × 27 = 81. That's 801."),
      it(3, "You owe $600 at about 2% a month and pay $30. What do you owe after the first month?", ["$570", "$582", "$588"], 1, "Interest is $12, so $18 goes to the debt. 600 − 18 = 582."),
      it(3, "$500 grows 10% a year. How much is there after two years?", ["$600", "$605", "$550"], 1, "500 × 1.1 × 1.1 = 605."),
    ],
    after: [
      it(1, "Which is bigger on almost every stub?", ["Gross pay", "Net pay", "They're the same"], 0, "Taxes come out of gross to leave net."),
      it(1, "You make $17 an hour and work 10 hours. What's your gross pay?", ["$27", "$170", "$117"], 1, "17 × 10 = 170."),
      it(1, "You pay your whole card balance by the due date. How much interest do most cards charge on what you bought?", ["None", "24%", "Half"], 0, "Most cards only charge interest on what you leave unpaid."),
      it(2, "Gross pay is $600. 7.65% comes out. How much is that?", ["$45.90", "$76.50", "$59.24"], 0, "600 × 0.0765 = 45.90."),
      it(2, "You make $22 an hour. What's time and a half?", ["$44", "$23.50", "$33"], 2, "22 × 1.5 = 33."),
      it(2, "You have $60 and save $30 a week. How long until you have $300?", ["10 weeks", "8 weeks", "12 weeks"], 1, "300 − 60 = 240, and 240 ÷ 30 = 8."),
      it(3, "You make $24 and work 45 hours in one week, with overtime past 40. What's your gross pay?", ["$1,080", "$1,140", "$1,620"], 1, "40 × 24 = 960, and 5 × 36 = 180. That's 1,140."),
      it(3, "You owe $900 at about 2% a month and pay $50. What do you owe after the first month?", ["$868", "$850", "$882"], 0, "Interest is $18, so $32 goes to the debt. 900 − 32 = 868."),
      it(3, "$1,000 grows 4% a year. How much is there after two years?", ["$1,080.00", "$1,081.60", "$1,040.00"], 1, "1,000 × 1.04 × 1.04 = 1,081.60."),
    ],
  },
  {
    id: "argue-data",
    school: "high",
    name: "Argue With Data",
    bucket: "words",
    line: "Spot a shaky study, a sneaky graph and a bad argument. Then build a good one.",
    standards: [
      { code: "CCSS RI.9-10.8", says: "Evaluate whether an argument's reasoning is valid and its evidence is enough" },
      { code: "CCSS W.9-10.1", says: "Write arguments that support claims with valid reasoning and evidence" },
      { code: "CCSS HSS-ID.C.9", says: "Tell the difference between correlation and causation" },
      { code: "CCSS HSS-IC.B.6", says: "Evaluate reports based on data" },
    ],
    lessons: [
      {
        id: "cause", title: "Together isn't because", minutes: 6,
        ways: {
          plain: ["When two things rise and fall together, that's correlation. It doesn't prove one causes the other.", "There are three other ways to get there. Something else causes both. The arrow points the other way. Or it's luck.", "Ice cream sales and sunburns go up in the same months. Ice cream doesn't burn anybody. Summer causes both. To show cause, researchers run an experiment: split people at random, change one thing, and compare."],
          story: ["The coach had a chart. Players with newer shoes scored more points. \"New shoes for everybody,\" he said.", "Renee kept the stats, and she had a question. \"Who has new shoes?\" Mostly the starters. They played three times as many minutes as anybody else.", "She redid the chart as points per minute. The shoes stopped mattering. \"It was never the shoes,\" she said. \"It was the minutes.\""],
          steps: ["Say the claim as \"A causes B.\"", "Flip it. Could B cause A?", "Look for a third thing that could cause both.", "Ask how they found out. Did they change something, or only watch?", "If they only watched, say \"goes along with,\" not \"causes.\""],
        },
        lab: { ask: "Tap the sentence that claims more than the study can show.", lines: ["Researchers asked 412 students at one school how often they eat breakfast.", "Students who ate breakfast most days had higher grades.", "Opening the cafeteria earlier will make everybody's grades go up."], right: 2, why: "They only watched. Kids who eat breakfast might also sleep more or have calmer mornings, and that could be what helps." },
        ask: [
          { q: "Towns with more fire trucks have more fires. What's the most likely reason?", options: ["Fire trucks start fires", "Bigger towns have more of both", "It has to be luck"], right: 1, why: "Town size is the third thing behind both." },
          { q: "Which study could show cause?", options: ["Ask people how much they sleep and how they feel", "Split people at random, change one group's bedtime, and compare", "Look up sleep on the internet"], right: 1, why: "Random groups with one change is an experiment." },
        ],
      },
      {
        id: "who", title: "Who did they ask?", minutes: 6,
        ways: {
          plain: ["A survey is only as good as who answered. If the people don't look like the group you're talking about, the number doesn't either.", "Asking everybody at the gym whether they exercise tells you about the gym. An online poll tells you about people who like online polls.", "Random picking is the fix: everybody in the group has the same chance of being asked. A random 500 beats 50,000 volunteers."],
          story: ["The student council wanted to know if people liked the new schedule. They put a poll on their page, and 88% said yes. Case closed.", "Then Omar asked who follows the council's page. Mostly people on the council, and their friends.", "He took the full student list and picked every tenth name, starting from a random one. He got 60 answers in the hall. Thirty-three liked it. That's 55%, a different story from 88."],
          steps: ["Name the group the claim is about.", "Find out who was asked, and how they were picked.", "Ask who's missing.", "Check how many people answered.", "Decide who the number is really about."],
        },
        ask: [
          { q: "You want to know what your whole school thinks of lunch. Who do you ask?", options: ["The first 40 people in the lunch line", "40 names picked at random from the student list", "Your 40 closest friends"], right: 1, why: "The lunch line leaves out everybody who skips lunch." },
          { q: "\"9 out of 10 people love it!\" What do you ask first?", options: ["Which 10 people, and who picked them?", "Is 9 a big number?", "What color is it?"], right: 0, why: "Ten people, picked by the company, tells you very little." },
        ],
      },
      {
        id: "graph", title: "Graphs that lean", minutes: 6,
        ways: {
          plain: ["A graph can use true numbers and still fool you. Look at the axis first. Bars that start at 90 instead of 0 make 96 look three times as tall as 92.", "Check the dates, because a line can look like a crash if it starts at the highest day. Check the units. And check percent against count: \"up 100%\" can mean from 1 to 2.", "A fair graph has labels, a source, and a scale that doesn't do the arguing for it."],
          story: ["The poster said sales had exploded. One bar towered over the other.", "Priya leaned in and read the tiny numbers. The short bar was 1,020. The tall one was 1,060. The axis started at 1,000.", "She redrew it from zero on a napkin. The two bars looked like twins. \"Four percent,\" she said. \"It's good. It isn't an explosion.\""],
          steps: ["Read the title, then ignore it.", "Read both axes. Where do they start?", "Check the first and last dates.", "Work out the real change as a percent.", "Now say what it shows, in one plain sentence."],
        },
        ask: [
          { q: "A bar graph's axis starts at 50. One bar is at 55 and one is at 60. How do they look?", options: ["The second looks twice as tall", "They look the same", "The first looks taller"], right: 0, why: "From 50, the bars are 5 and 10 tall. The real change is about 9%." },
          { q: "\"Complaints doubled this year!\" They went from 2 to 4 out of 9,000 customers. What's fair to say?", options: ["It's a disaster", "Both years, almost nobody complained", "The number is fake"], right: 1, why: "Doubling a tiny number still leaves a tiny number." },
        ],
      },
      {
        id: "build", title: "Build your case", minutes: 7,
        ways: {
          plain: ["A strong argument has four parts. A claim somebody could disagree with. Evidence you can check. Reasoning that ties the two together. And the best point from the other side, answered fairly.", "The last one feels like giving ground. It isn't. Readers already thought of it, and they trust you more when you say it first.", "Then cut anything that attacks people instead of ideas. It feels good, and it costs you the room."],
          story: ["Jada had three minutes at the city meeting. Her first draft said the park lights should stay on because it was obvious.", "Her second draft had the numbers: four more games a week, 71% of homes in favor. It still felt thin. So she added the thing she was scared of. \"Two people complained about noise. Both live on the north side, so turn off the north speakers at nine.\"", "She'd planned one more line, about people who go to bed early. She crossed it out in the hallway. The vote was five to two."],
          steps: ["Write your claim in one sentence.", "List two facts that support it, with where they came from.", "Finish this: \"This matters because…\"", "Write the best argument against you. Answer it.", "Read it out loud. Cut anything that's only an insult."],
        },
        lab: { ask: "Tap the line that hurts this argument.", lines: ["The rec league added four night games a week.", "A survey of 300 households, picked at random, found 71% in favor.", "Some neighbors worry about noise, and two complaints were filed.", "Besides, only boring people go to bed at nine."], right: 3, why: "It insults the people you need to win over, and it proves nothing. The complaints line helps you, because it shows you're being fair." },
        ask: [
          { q: "Which is a claim you can argue?", options: ["The park has eleven lights", "The city should keep the lights on until eleven", "I like the park"], right: 1, why: "Somebody could disagree, and you could bring evidence." },
          { q: "Why bring up the other side's best point?", options: ["To fill space", "To show you've thought it through, and answer it", "To confuse people"], right: 1, why: "Answering the hard part is what makes people trust the rest." },
        ],
      },
    ],
    before: [
      it(1, "Two things go up at the same time. What do you know for sure?", ["One causes the other", "They go up at the same time", "Both are bad"], 1, "Moving together isn't proof of cause."),
      it(1, "Which is evidence?", ["\"It's obvious\"", "\"In a count of 200 cars, 64 were speeding\"", "\"Everybody says so\""], 1, "It's a number somebody could check."),
      it(1, "Which question checks a survey?", ["Who was asked?", "Was it fun?", "Is it long?"], 0, "Who answered decides who the number is about."),
      it(2, "Which claim goes too far?", ["Breakfast eaters at one school had higher grades", "Breakfast causes good grades everywhere", "The study asked 412 students"], 1, "One school, and they only watched.", CAFE),
      it(2, "A bar graph's axis starts at 80. What should you do?", ["Trust the shape", "Read the numbers, not the heights", "Skip the graph"], 1, "Bars that don't start at zero stretch small gaps."),
      it(2, "An online poll gets 20,000 votes. Why might it still be wrong about the city?", ["20,000 is too few", "People chose themselves to answer", "Polls are illegal"], 1, "Volunteers aren't a random sample."),
      it(3, "What could be the third thing behind both breakfast and grades?", ["The color of the cafeteria", "Calmer mornings and more sleep", "The number of students asked"], 1, "It could lead to both breakfast and better grades.", CAFE),
      it(3, "A store's sales went from 4,000 to 4,200. The ad says \"SALES SOAR.\" What was the real change?", ["5%", "20%", "200%"], 0, "200 ÷ 4,000 = 0.05."),
      it(3, "You want to show that a study app raises scores. Which plan is strongest?", ["Ask fans of the app", "Give it to a random half of the class and compare both halves", "Compare this year with last year"], 1, "Random groups with one difference is what shows cause."),
    ],
    after: [
      it(1, "\"Goes along with\" is another way to say...", ["Causes", "Is correlated with", "Is the opposite of"], 1, "It's the honest phrase when nobody ran an experiment."),
      it(1, "Which is a claim you could argue?", ["The bus has 40 seats", "The bus should run until midnight", "I took the bus"], 1, "Somebody could disagree, and evidence could help decide."),
      it(1, "What makes a sample random?", ["Everybody has the same chance of being picked", "You pick whoever's close", "People sign up"], 0, "Chance decides, so nobody's opinion does."),
      it(2, "Which line is evidence, not an attack?", ["Only boring people go to bed at nine", "71% of 300 random households were in favor", "The city should keep the lights on"], 1, "It's a number with a method behind it.", PARK),
      it(2, "Cities with more libraries have more crime. What's the most likely reason?", ["Books cause crime", "Bigger cities have more of both", "Crime builds libraries"], 1, "Size is the third thing."),
      it(2, "\"Up 100%!\" The count went from 3 to 6. What's the fairest headline?", ["\"Numbers explode\"", "\"Three more than last year\"", "\"Nothing changed\""], 1, "With small counts, give the count."),
      it(3, "What does the writer do well?", ["Brings up the noise complaints", "Calls people boring", "Leaves out how the survey was done"], 0, "Naming the other side's point makes the rest easier to trust.", PARK),
      it(3, "A graph's axis runs from 200 to 210. One bar is at 202, one at 208. About how big is the real difference?", ["3%", "300%", "60%"], 0, "6 ÷ 202 is about 0.03, even though one bar looks four times as tall."),
      it(3, "A gym says members live longer than other people. What's the best question?", ["Were they already healthier when they joined?", "How many treadmills are there?", "What does it cost?"], 0, "Healthier people may be the ones who join. The arrow could point the other way."),
    ],
  },
];
