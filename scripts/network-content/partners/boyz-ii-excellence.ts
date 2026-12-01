// Boyz II Excellence: starter content for a partner organization on the
// Forever Forward Learning Network.
//
// Org facts come only from the Boyz II Excellence site
// (https://boyz-ii-excellence.vercel.app): mentorship for boys 9 to 17 across
// the Inland Empire, seven pillars, quarterly campus tours, navy and orange
// branding. Nothing here invents partners, numbers, staff or testimonials.
//
// Voice of the sections: a mentor talking to a young man. Confident,
// respectful, straight with him, no preaching. Lessons teach general, hedged
// facts in a US context and point to a trusted adult or bank for anything
// personal. The sponsor is a sample and keeps "(sample)" in its name.

import type { PartnerOrg } from "./types";

export const BOYZ_II_EXCELLENCE: PartnerOrg = {
  slug: "boyz-ii-excellence",
  name: "Boyz II Excellence",
  tagline: "Every young man deserves someone in his corner.",
  about:
    "Boyz II Excellence connects boys across the Inland Empire with trained, background-checked mentors, then builds on that bond with real skills in money, STEM, AI, school and college prep. Our mission is to empower young males ages 9 to 17, particularly from underserved communities, so they grow into confident, capable young men.",
  primary_color: "#0F2742",
  accent_color: "#E8650A",
  website_url: "https://boyz-ii-excellence.vercel.app",
  audience_note:
    "Boys 13 to 17 in the Senior Division. Junior Division members (9 to 12) take courses with their mentor.",

  /* ====================================================================== */
  /* Lessons                                                                */
  /* ====================================================================== */
  lessons: [
    /* ---------------------------------------------------------------------- */
    {
      key: "bie-earning-your-first-money",
      title: "Earning your first money",
      topic: "money",
      summary: "Jobs and side hustles for teens, the rules for young workers, and where your paycheck goes before it reaches you.",
      est_minutes: 10,
      body: `## Two ways to start earning

At 13 to 17, you have more options than you might think. Most of them fall into two groups: working for someone else, and working for yourself.

**A job** means an employer pays you for your time. Common first jobs include restaurants, grocery stores, movie theaters, summer camps, and city summer youth programs. You show up on schedule, do the work, and get paid on a regular payday.

**A side hustle** means you sell a product or service yourself: mowing lawns, washing cars, tutoring younger kids, pet sitting, editing videos, or fixing up and reselling things. You set your own hours and prices. You also find your own customers, buy your own supplies, and keep track of your own money.

Both are real work, and both teach you something an allowance never will.

## Rules for young workers

There are laws about when and how much teens can work. Under federal law, workers who are 14 and 15 can only work limited hours, especially on school days, and some jobs are off limits until 18 because they're dangerous. States add their own rules on top. In California, for example, workers under 18 usually need a work permit, which you typically get through your school.

The rules depend on your age and your state, so ask your school office or a trusted adult before you start. A good employer follows these rules. An employer who tells you to ignore them is showing you who they are.

## Getting hired

Employers hiring teens mostly want to know three things. Will you show up? Will you work hard? Can you get along with people? You can prove all three before you have any experience.

- Fill out the application completely and neatly.
- Line up one or two **references**, like a coach, teacher, or mentor, who have agreed to speak for you.
- Practice simple interview questions out loud: "Why do you want this job?" and "Tell me about a time you worked on a team."
- Show up a few minutes early, dressed a step nicer than the job requires, and look people in the eye when you shake hands.

Your mentor can run a practice interview with you. Take him up on it.

## Your first paycheck

Say you earn $15 an hour and work 20 hours over two weeks. That's $300. Then your first check shows up, and it's less than $300. Nobody stole from you. That's **withholding**.

Your **gross pay** is what you earned before anything comes out. Your **net pay**, often called take-home pay, is what actually lands in your account.

In between, your employer holds back some money and sends it to the government for you. Common pieces include:

- **Federal income tax.** The amount depends on what you earn and on a form you fill out when you're hired, called a **W-4**.
- **Social Security and Medicare.** These fund benefits for retired and disabled workers and health coverage for older people. You pay in now and may benefit later.
- **State taxes and programs.** These depend on your state. Some states also take out a small amount for programs like disability insurance.

Your **pay stub** lists every piece. Read it each payday. Make sure your hours and your pay rate are right. Mistakes happen, and catching them is on you.

## Taxes at the end of the year

After the year ends, your employer sends you a **W-2**, a form that shows what you earned and what was withheld. Many teens with small incomes get some or all of their withheld income tax back as a **refund** after filing a tax return. Whether you need to file, and what you might get back, depends on your situation, so sit down with a trusted adult the first time.

Side hustle money counts as income too. Nobody withholds anything from it, and if your business earns more than a small amount in a year, you may owe tax on it. Keep a simple record of what you earn and spend from day one, and ask a trusted adult or a free tax help program about the rules for you.

## Remember this

- You can earn through a **job** (someone pays for your time) or a **side hustle** (you sell a product or service yourself).
- Teens have work rules that depend on age and state. Ask your school office before you start.
- **Gross pay** is what you earned. **Net pay** is what you take home after withholding.
- Withholding often includes federal income tax, Social Security and Medicare, and sometimes state taxes.
- Read your **pay stub** every payday and check your hours and rate.
- Side hustle income can be taxable too, so keep records from the start.`,
      key_points: [
        "Teens can earn through a job, where an employer pays for your time, or a side hustle, where you sell a product or service yourself.",
        "Federal and state laws limit when and how much teens can work; in California, workers under 18 usually need a work permit through their school.",
        "Gross pay is what you earned; net pay, or take-home pay, is what lands in your account after withholding.",
        "Withholding commonly includes federal income tax, Social Security and Medicare, and in many states, state taxes.",
        "Your pay stub lists every deduction, and you should check your hours and pay rate on it every payday.",
        "Side hustle income can be taxable even though nothing is withheld, so keep records and ask a trusted adult about the rules.",
      ],
      questions: [
        {
          prompt: "You worked 20 hours at $15 an hour, but your paycheck is less than $300. What's the most likely reason?",
          options: [
            "Your employer kept part of it as a hiring fee",
            "Taxes and other amounts were withheld before you were paid",
            "Teens are only allowed to keep part of what they earn",
            "Your bank charged you for depositing it",
          ],
          correct_index: 1,
          explanation: "Withholding for taxes like federal income tax, Social Security and Medicare is why net pay is lower than gross pay.",
        },
        {
          prompt: "What is net pay?",
          options: [
            "Your hourly rate",
            "What you earned before anything was taken out",
            "What you actually take home after withholding",
            "The tax refund you get at the end of the year",
          ],
          correct_index: 2,
          explanation: "Net pay is your take-home pay, the amount left after withholding.",
        },
        {
          prompt: "You're 15, live in California, and just got offered your first job. What should you check first?",
          options: [
            "Whether you need a work permit and what hours you're allowed to work",
            "Whether the job pays in cash so you can skip taxes",
            "Whether you can work past midnight on school nights",
            "Nothing, because work rules only apply to adults",
          ],
          correct_index: 0,
          explanation: "Teens in California usually need a work permit, and age-based hour limits apply. Your school office can help.",
        },
        {
          prompt: "Which of these is a side hustle rather than a job?",
          options: [
            "Working the register at a grocery store",
            "Being a camp counselor paid by the city",
            "Bussing tables at a restaurant",
            "Charging neighbors to wash their cars on weekends",
          ],
          correct_index: 3,
          explanation: "In a side hustle you sell your own service and find your own customers instead of being paid by an employer.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-budgeting",
      title: "Building a budget that works",
      topic: "money",
      summary: "Track where your money goes, sort needs from wants, and give every dollar a job before it arrives.",
      est_minutes: 9,
      body: `## What a budget is

A **budget** is a plan for your money. It lists what comes in, called **income**, and what goes out, called **expenses**, over a set stretch of time, like a week or a month.

The goal is simple: spend less than you bring in, and know exactly where the rest goes. A budget isn't about never having fun. It's about deciding ahead of time, instead of wondering at the end of the month where it all went.

## Step 1: Know your income

Start with what you can count on. For a paycheck, use your **net pay**, the amount that actually lands in your account, not your hourly rate times your hours. For allowance, side hustle money, or gifts, use what you usually get, not your best month.

If your income changes a lot, plan around a lower, safer number. Extra money in a good month is a bonus, not a reason to spend more.

## Step 2: Track your spending

Before you plan, find out where your money goes now. For two weeks, write down every dollar you spend. Use a notes app, a spreadsheet, or the spending list in your bank's app. Snacks, game purchases, rides, subscriptions: all of it.

Most people are surprised. Small things add up fast. Say you spend $6 a day on snacks and drinks after school. That's about $30 a school week, and well over $100 a month.

## Step 3: Sort needs and wants

**Needs** are things you have to pay for, like your share of a phone bill, bus fare to work, or school costs. **Wants** are things you'd like to have, like new sneakers, eating out, or game skins.

Wants aren't bad. A budget with zero fun in it usually gets abandoned. The point is to cover needs first and choose wants on purpose.

Some things are part need and part want. You need to eat; you want to eat out. You need shoes; you want the expensive pair. Be honest with yourself about which part is which.

## Step 4: Give every dollar a job

Now build the plan. A common starting idea for adults is the **50/30/20 rule**: about 50 percent of take-home pay for needs, 30 percent for wants, and 20 percent for savings. It's a rough guide, not a law.

Many teens have fewer needs because family covers housing and food. That's a real advantage. It means you can save a bigger share than most adults can. Here's one example. Say you take home $400 a month:

- Needs (your share of the phone bill, bus fare): $80
- Savings: $160
- Wants (food with friends, games, clothes): $160

The exact split is yours to choose. What matters is that you decide before the money arrives, and that savings gets a real slice, not whatever is left over.

## Step 5: Check in and adjust

A budget isn't something you write once and forget. Look at it every week or two. Did you spend what you planned? If you went over on food, where will you pull back next month? If something changed, like more hours at work, update the plan.

Missing your budget doesn't mean you failed. It means you got information. Adjust and keep going. People who stick with budgeting aren't perfect. They just keep checking.

## Tools that help

- **Separate spots.** Some people split money into separate envelopes or separate bank accounts, so they can see at a glance what's left for each thing.
- **A simple spreadsheet.** Income at the top, categories below, and a column for what you planned and what you actually spent.
- **Your bank's app.** Many apps sort spending into categories for you.

The best tool is the one you'll actually use. Try one for a month before you decide it doesn't work.

## Remember this

- A **budget** is a plan for your **income** and **expenses** over a set time.
- Use **net pay**, and a safe, usual amount, when you plan your income.
- Track every dollar for two weeks to see where your money really goes.
- Cover **needs** first, then choose **wants** on purpose.
- The **50/30/20 rule** is a starting idea. Teens can often save more than 20 percent.
- Check your budget every week or two and adjust without beating yourself up.`,
      key_points: [
        "A budget is a plan for your income and expenses over a set time, so you decide where money goes instead of wondering where it went.",
        "Plan with net pay and a usual, safe amount, not your hourly rate or your best month.",
        "Tracking every dollar for two weeks shows where your money really goes; small daily purchases add up fast.",
        "Needs are things you must pay for; wants are things you'd like. Cover needs first and choose wants on purpose.",
        "The 50/30/20 rule (needs, wants, savings) is a rough starting guide, and teens with fewer needs can often save more.",
        "A budget works when you check it every week or two and adjust; going over is information, not failure.",
      ],
      questions: [
        {
          prompt: "You earn $15 an hour and work 10 hours a week. Which number should you use for income in your budget?",
          options: [
            "$150 a week, your hourly rate times your hours",
            "The amount that actually lands in your account after withholding",
            "Your best week ever, to stay motivated",
            "Whatever you hope to earn next year",
          ],
          correct_index: 1,
          explanation: "Budget with net pay. Withholding means your take-home amount is lower than hours times rate.",
        },
        {
          prompt: "Which of these is a want, not a need?",
          options: [
            "Bus fare to get to your job",
            "Your share of the phone bill you agreed to pay",
            "A new gaming headset when your current one works fine",
            "A required calculator for math class",
          ],
          correct_index: 2,
          explanation: "A new headset is something you'd like, not something you have to pay for, so it's a want.",
        },
        {
          prompt: "Under the 50/30/20 rule, what does the 20 stand for?",
          options: [
            "About 20 percent of take-home pay for savings",
            "About 20 percent for wants",
            "About 20 percent for taxes",
            "About 20 dollars a week for food",
          ],
          correct_index: 0,
          explanation: "The rule suggests roughly 50 percent for needs, 30 for wants and 20 for savings.",
        },
        {
          prompt: "You went $40 over your food budget this month. What's the best next step?",
          options: [
            "Quit budgeting, since it clearly doesn't work for you",
            "Take the $40 out of your savings and forget about it",
            "Stop tracking food so it doesn't show up",
            "Look at where the extra went and adjust your plan for next month",
          ],
          correct_index: 3,
          explanation: "Going over is information. Find the cause, then adjust the plan.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-saving-and-goals",
      title: "Saving with a goal",
      topic: "money",
      summary: "Pay yourself first, set goals with a number and a date, and build a small emergency fund.",
      est_minutes: 9,
      body: `## Why save at all

**Saving** means keeping some money now so you have it later. It gives you two things. First, a way to get bigger things that one paycheck can't cover. Second, a cushion for when life surprises you.

Without savings, every surprise becomes a crisis. With savings, a lot of crises become inconveniences.

## Pay yourself first

Most people try to save whatever is left at the end of the month. Usually that's nothing. Flip the order. The day money comes in, move your savings out first, then live on the rest. This is called **paying yourself first**.

Make it automatic if you can. Many banks and credit unions let you set up an **automatic transfer** from checking to savings on payday. Money you never see in your spending account is money you don't miss.

## Set goals that actually happen

Vague goals like "save more" rarely work. Strong goals have a number and a deadline. Some people use the word **SMART**: specific, measurable, achievable, relevant, and time-bound.

- Weak: "I want to save for a car."
- Strong: "I want $2,400 for a used car down payment by next June."

Then do the math. Say June is 12 months away. $2,400 divided by 12 is $200 a month, or about $50 a week. Now you know whether the goal fits your income. If it doesn't, you have three levers: lower the amount, push back the date, or find more income.

## Short, medium and long term

- **Short-term goals** are weeks to a few months away: new shoes, a concert, a birthday gift.
- **Medium-term goals** are a year or two out: a car, a laptop, a trip.
- **Long-term goals** are years away: college costs, your first apartment, a business.

You can save for more than one goal at a time. Many people split each deposit between goals, like $30 toward a laptop and $20 toward college.

## Your emergency fund

An **emergency fund** is money set aside only for surprises: a cracked phone screen, a car repair, a paycheck that comes up short. Adults are often advised to work toward a few months of living expenses. As a teen, start smaller. Even a hundred dollars or two can keep a bad day from turning into a bad month.

The rule is simple. Emergency money is for emergencies. A sneaker sale is not an emergency, no matter how good the price is.

## Where to keep your savings

A shoebox at home is risky. Cash can be lost, stolen, or quietly spent. A **savings account** at a bank or credit union keeps money safe and usually pays you **interest**, a small amount the bank pays you for keeping your money there.

Interest rates differ a lot from one account to another. A **high-yield savings account** usually pays more than a basic one. Compare a few before you open one, and ask a trusted adult or the bank to explain any fees or rules.

It also helps to keep savings in a separate account from your spending money. If it isn't connected to your debit card, it's much harder to spend by accident.

## Staying on track

- **Write your goal down** and put it somewhere you'll see it every day.
- **Track your progress.** Watching the number climb is motivating.
- **Celebrate milestones** in small, cheap ways when you hit a quarter, half, and three quarters of the way.
- **Restart fast.** If you miss a week, don't quit. Pick it back up the next payday.

Saving isn't about having a lot of money. It's a habit, and the habit matters more than the amount. A young man who saves $10 every week for years has built something most people never do.

## Remember this

- **Pay yourself first**: move savings out the day money comes in.
- Strong goals have a **number and a deadline**. Divide to find what you need each week or month.
- Goals can be **short-term**, **medium-term**, or **long-term**, and you can save for more than one.
- An **emergency fund** is only for real surprises. Start small.
- A **savings account** keeps money safe and earns **interest**. Compare rates and fees.
- The habit matters more than the amount.`,
      key_points: [
        "Paying yourself first means moving savings out the day money comes in, ideally with an automatic transfer.",
        "Strong savings goals have a specific number and a deadline; dividing the amount by the time tells you what to save each week or month.",
        "If a goal doesn't fit your income, you can lower the amount, push back the date, or find more income.",
        "An emergency fund is money kept only for real surprises, and teens can start with a small amount.",
        "A savings account at a bank or credit union keeps money safer than cash at home and usually pays interest; rates and fees vary, so compare.",
        "Keeping savings separate from spending money makes it harder to spend by accident.",
      ],
      questions: [
        {
          prompt: "What does it mean to pay yourself first?",
          options: [
            "Buy something for yourself every payday as a reward",
            "Move money into savings as soon as you get paid, before spending",
            "Pay all your bills before anyone else's",
            "Save whatever is left at the end of the month",
          ],
          correct_index: 1,
          explanation: "Saving first, before spending, means savings actually happens instead of getting whatever is left.",
        },
        {
          prompt: "Which savings goal is strongest?",
          options: [
            "Save more this year",
            "Get a laptop eventually",
            "Save $600 for a laptop by August 1",
            "Stop wasting money",
          ],
          correct_index: 2,
          explanation: "It has a specific amount and a deadline, so you can figure out what to save each week.",
        },
        {
          prompt: "You want $1,200 in 6 months. About how much do you need to save each month?",
          options: ["$200", "$100", "$600", "$1,200"],
          correct_index: 0,
          explanation: "$1,200 divided by 6 months is $200 a month.",
        },
        {
          prompt: "Which of these is the best use of an emergency fund?",
          options: [
            "Limited-edition sneakers that are on sale today",
            "Concert tickets your friends just bought",
            "A new phone because a newer model came out",
            "A car repair you need so you can keep getting to your job",
          ],
          correct_index: 3,
          explanation: "An emergency fund is for real, unplanned needs, like a repair that protects your income.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-banking-basics",
      title: "Banking basics",
      topic: "money",
      summary: "Banks and credit unions, checking and savings, debit cards, overdrafts and payment apps.",
      est_minutes: 10,
      body: `## Banks and credit unions

A **bank** is a business that holds your money, lets you spend it, and lends money to other people. A **credit union** does the same jobs, but it's a nonprofit owned by its members, the people who bank there. Credit unions often have lower fees. Banks often have more branches and ATMs. Both can be good choices.

At most banks, your deposits are protected by the **FDIC**. At most credit unions, they're protected by the **NCUA**. Both are government-backed insurance that covers your deposits, generally up to $250,000, if the bank or credit union fails. Look for one of those names before you open an account.

## Checking and savings

- A **checking account** is for everyday money. You use a debit card with it, pay bills from it, and get your paycheck deposited into it.
- A **savings account** is for money you're keeping. It usually earns interest and may limit how often you can take money out.

Many people use both. The paycheck goes into checking, and a set amount moves to savings automatically.

## Opening an account as a teen

If you're under 18, most banks and credit unions require a parent or guardian to open the account with you. This is often called a **joint** or **teen** account. You'll usually need ID, your Social Security number, and sometimes a small first deposit.

Before you sign anything, ask:

- Are there monthly fees, and how do I avoid them?
- Is there a minimum balance I have to keep?
- What happens if I spend more than I have?
- Which ATMs can I use for free?

If you don't understand an answer, ask again. That's what they're there for.

## Debit cards and overdrafts

A **debit card** takes money straight out of your checking account. It's convenient, but it only works well if you know your balance.

If you spend more than you have, you **overdraft** your account. Some banks decline the purchase. Others let it go through and charge an **overdraft fee**, which can cost more than what you were buying. Paying a big fee for a $5 snack is a terrible trade. Check your balance in your bank's app before you spend, and ask your bank how overdrafts work on your account.

A debit card spends your own money. A credit card borrows money you have to pay back. That difference matters a lot, and we'll get into credit soon.

## Direct deposit

When you get a job, your employer will probably offer **direct deposit**: your pay goes straight into your account on payday. You'll give your employer your **account number** and your bank's **routing number**. It's faster and safer than a paper check, and many banks drop certain fees when you set it up.

## Payment apps

Apps like Cash App, Venmo, and Zelle let you send money to people instantly. Most require you to be 18, or to use an account a parent or guardian sets up for you. They're useful, but treat every payment like handing over cash:

- Payments are often instant and can be hard or impossible to reverse.
- Only send money to people you know and trust in real life.
- Double check the name, username, or phone number before you hit send.
- These apps usually don't protect you the way a credit card might if you pay a stranger who never delivers.

If someone you don't know asks you to pay first through an app, slow down. That's how a lot of scams start.

## Keep your account safe

- Never share your PIN, password, or the sign-in codes your bank sends you. Your real bank won't ask for them.
- Turn on alerts so you get a message for every purchase and deposit.
- Look over your account every week. Report anything you don't recognize right away.

## Remember this

- A **credit union** is member-owned; a **bank** is a business. Both can work well.
- Look for **FDIC** or **NCUA** insurance before opening an account.
- **Checking** is for everyday spending; **savings** is for money you're keeping.
- Under 18, you'll usually need a parent or guardian to open an account with you.
- Know your balance before using a **debit card** to avoid **overdraft fees**.
- Treat **payment apps** like cash: only pay people you know and trust.`,
      key_points: [
        "Banks and credit unions both hold money and offer accounts; credit unions are member-owned nonprofits and often have lower fees.",
        "FDIC insurance at banks and NCUA insurance at credit unions protect deposits, generally up to $250,000, if the institution fails.",
        "Checking accounts are for everyday spending; savings accounts are for money you keep and usually earn interest.",
        "Teens under 18 usually need a parent or guardian to open an account, and should ask about fees, minimums and overdrafts first.",
        "Spending more than your debit balance can cause a declined purchase or an overdraft fee, so check your balance before you spend.",
        "Payment app transfers are often instant and hard to reverse, so treat them like cash and only pay people you know and trust.",
      ],
      questions: [
        {
          prompt: "What's the main difference between a checking account and a savings account?",
          options: [
            "Checking is for everyday spending; savings is for money you're keeping and usually earns interest",
            "Checking earns more interest than savings",
            "Savings comes with a debit card; checking does not",
            "Only adults can have a savings account",
          ],
          correct_index: 0,
          explanation: "Checking handles daily money; savings holds money you're setting aside, usually with some interest.",
        },
        {
          prompt: "You have $20 in checking and use your debit card for a $25 purchase. What might happen?",
          options: [
            "The bank covers the $5 for free as a gift",
            "The purchase is declined, or it goes through and you're charged an overdraft fee",
            "The extra $5 is taken from your next paycheck by your employer",
            "Nothing, because debit cards have no limits",
          ],
          correct_index: 1,
          explanation: "Depending on the bank, overspending can lead to a declined purchase or an overdraft fee.",
        },
        {
          prompt: "A stranger online asks you to send $40 through a payment app to hold a pair of sneakers. Why is this risky?",
          options: [
            "Payment apps charge large fees for every transfer",
            "The app will report you for buying sneakers",
            "App payments are often instant and hard to get back if the seller never delivers",
            "Teens aren't allowed to buy shoes online",
          ],
          correct_index: 2,
          explanation: "App payments work like cash. Once you send it to a stranger, you may never get it back.",
        },
        {
          prompt: "What makes a credit union different from a bank?",
          options: [
            "Credit unions don't hold money",
            "Credit unions aren't allowed to offer debit cards",
            "Credit unions only serve businesses",
            "Credit unions are nonprofits owned by their members",
          ],
          correct_index: 3,
          explanation: "A credit union is owned by the people who bank there, which is why fees are often lower.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-credit-basics",
      title: "Credit and your credit score",
      topic: "money",
      summary: "What credit is, how a credit score works, what moves it, and how to start your credit life on the right foot.",
      est_minutes: 10,
      body: `## What credit is

**Credit** means borrowing money now and paying it back later. A credit card, a car loan, a student loan, and a mortgage on a house are all kinds of credit.

Most credit costs extra. That extra is **interest**, a fee for borrowing, usually shown as a yearly rate called the **APR** (annual percentage rate). The higher the APR, the more borrowing costs you.

## Your credit report

When you borrow, lenders report how you handle it to companies called **credit bureaus**. The three major ones in the US are Equifax, Experian, and TransUnion. Each keeps a **credit report** on you: a record of your accounts, your balances, and whether you paid on time.

You can check your credit reports for free at AnnualCreditReport.com, the official site for free reports. Watch out for look-alike sites that charge money or try to sign you up for something.

Most teens don't have a credit report yet. That's normal. If you're a teen and you do find accounts you never opened, tell a trusted adult right away, because it could mean someone is using your identity.

## Your credit score

A **credit score** is a three-digit number that sums up your credit report. The most widely used scoring models, FICO and VantageScore, use a range of 300 to 850. Higher is better.

Lenders use your score to decide whether to lend to you and how much interest to charge. A higher score usually means a lower rate. Over a car loan or a home loan, a lower rate can save a lot of money. Landlords, and some phone and utility companies, may also look at your credit before they say yes.

## What moves your score

The exact formulas aren't public, but the main factors are well known:

- **Payment history.** Do you pay on time? This is usually the biggest factor. A payment that's a month or more late can hurt your score for years.
- **Amounts owed.** How much of your available credit are you using? Using a small share of your limit is better. This share is called **credit utilization**. Many experts suggest keeping it under about 30 percent, and lower is better.
- **Length of credit history.** Older accounts help. This is the one factor you can't rush.
- **New credit.** Applying for a lot of accounts in a short time can lower your score a little.
- **Credit mix.** Having different types of credit can help a bit.

## How credit cards really work

A credit card lets you borrow up to a **credit limit**. Each month you get a statement showing what you owe. If you pay the full balance by the due date, you usually pay no interest at all.

If you pay only the **minimum payment**, the rest carries over and interest gets added, and credit card rates are often high. Say you put $500 on a card and only pay the minimum each month. Depending on the rate, it could take a long time to pay off, and you'd pay back more than the $500 you spent. That's how people end up paying for things they don't even own anymore.

## Starting well

- **Age rules.** You generally can't open a credit card in your own name until 18. Under 21, federal law generally requires you to show your own income or have a co-signer.
- **Authorized user.** Some parents add a teen to their card as an **authorized user**. Depending on the card company, this can help start your credit history, but the adult's habits affect you too. Talk it over as a family.
- **Starter cards.** When you're ready, some people begin with a **secured credit card**, where a deposit you put down sets your limit, or a student card. Ask your bank or credit union what they offer.
- **The simple system.** Put one small, planned expense on the card, like a phone bill you already budget for. Pay the full balance every month. Set up autopay so you never miss a due date.
- **Protect your name.** Never let anyone open an account using your name or Social Security number.

## Remember this

- **Credit** is borrowing now and paying back later, usually with **interest**.
- **Credit bureaus** keep your **credit report**. Check it free at AnnualCreditReport.com.
- Common **credit scores** run from 300 to 850. Higher scores usually mean lower interest.
- **Paying on time** usually matters most. Keep **credit utilization** low.
- Paying only the **minimum** on a card lets interest pile up.
- Start small, pay in full every month, and protect your personal information.`,
      key_points: [
        "Credit is borrowing money now and paying it back later, usually with interest shown as a yearly rate called the APR.",
        "Credit bureaus keep credit reports on your borrowing history; you can check yours free at AnnualCreditReport.com.",
        "Common credit scores (FICO and VantageScore) range from 300 to 850, and higher scores usually get lower interest rates.",
        "Paying on time is usually the biggest factor in a credit score; keeping credit utilization low also helps.",
        "Paying a credit card in full by the due date usually avoids interest; paying only the minimum lets interest pile up.",
        "You generally need to be 18 for your own card, and under 21 you usually need your own income or a co-signer; start small and pay in full.",
      ],
      questions: [
        {
          prompt: "Which habit usually matters most for a strong credit score?",
          options: [
            "Opening as many cards as possible",
            "Paying every bill on time",
            "Carrying a balance from month to month",
            "Checking your score every day",
          ],
          correct_index: 1,
          explanation: "Payment history is usually the biggest factor in a credit score.",
        },
        {
          prompt: "Your card has a $1,000 limit. Which balance is best for your credit utilization?",
          options: ["$950", "$700", "$500", "$100"],
          correct_index: 3,
          explanation: "$100 is 10 percent of the limit. Using a small share of your available credit is better.",
        },
        {
          prompt: "What happens if you pay only the minimum on your credit card each month?",
          options: [
            "The rest carries over and interest is added, so you pay back more than you spent",
            "The bank forgives the rest of the balance",
            "Your credit limit automatically doubles",
            "Nothing, as long as you pay something",
          ],
          correct_index: 0,
          explanation: "Any unpaid balance carries over and grows with interest, which on cards is often high.",
        },
        {
          prompt: "Where can you check your credit reports for free?",
          options: [
            "Any site that shows up first in a search",
            "A site that asks for a credit card to start a free trial",
            "AnnualCreditReport.com, the official site for free reports",
            "Your school's website",
          ],
          correct_index: 2,
          explanation: "AnnualCreditReport.com is the official free source. Look-alike sites may charge you or sell you things.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-investing-basics",
      title: "Investing basics: time is your edge",
      topic: "money",
      summary: "Compound growth, risk and reward, common types of investments, and how to tell investing from hype.",
      est_minutes: 10,
      body: `## Saving and investing are different

**Saving** keeps your money safe and easy to reach, usually in a savings account. **Investing** means putting money into something you expect to grow in value over time, knowing that it could also lose value.

Savings is for short-term goals and emergencies. Investing is generally for money you won't need for many years, often five or more. That way, if the value drops for a while, you have time to wait for it to recover.

## Compound growth

When an investment earns money, and then those earnings start earning money too, that's **compound growth**. Think of a snowball rolling downhill. It starts small and slow, then picks up size faster and faster.

Here's an example. Say you invest $1,000 one time and it grows an average of 7 percent a year. That rate is only an example. Real returns go up and down from year to year, and nothing is promised.

- After 10 years: about $1,970
- After 20 years: about $3,870
- After 30 years: about $7,610

You never added another dollar. Yet the money grew more in the last 10 years than in the first 20 combined. That's compounding at work.

A quick shortcut is the **rule of 72**. Divide 72 by the yearly growth rate to estimate how many years it takes money to double. At 7 percent, that's 72 divided by 7, or about 10 years.

This is why starting young matters so much. Someone who starts small at 16 gives their money years of extra time that someone starting at 35 can't buy back.

## Common types of investments

- **Stocks.** A stock is a small piece of ownership in a company. If the company grows, the stock's price can rise. If the company struggles, the price can fall, sometimes all the way to nothing.
- **Bonds.** A bond is a loan you make to a company or government, which pays you interest. Bonds are usually less risky than stocks, with lower expected growth.
- **Funds.** A fund is a basket that holds many stocks, bonds, or both. An **index fund** follows a whole section of the market, like the 500 large companies in the S&P 500. Because a fund spreads your money out, one company's bad year hurts less.

## Risk and reward

In investing, a higher possible reward almost always comes with higher risk. Over long periods, stocks have historically grown more than savings accounts, but they can drop a lot in a single year. Past results never guarantee future ones.

Two habits help you manage risk:

- **Diversify.** Don't put all your money in one company or one idea. Spreading it out means one loss won't wipe you out.
- **Think long term.** Markets rise and fall. People who panic and sell during a drop often lock in their losses. Historically, people who held on through the dips have tended to do better over long stretches.

## Hype is not investing

Be careful with:

- Anyone promising **guaranteed** big returns, fast. That's a red flag, not an opportunity.
- Influencers pushing something they may be paid to promote, or that they profit from when you buy.
- Pressure to buy right now before you miss out.
- Anything you can't explain in your own words.

Some things, like cryptocurrency, meme stocks, and trading apps that feel like video games, can swing wildly in price. Some people make money. Many lose it. If losing the money would hurt you, it isn't money to gamble with.

## How teens can start

In the US, you generally must be 18 to open an investing account on your own. Before that, a parent or guardian can open a **custodial account** for you. If you have a job, some families also look at a **custodial Roth IRA**, a retirement account with tax benefits for people who have earned income. The rules matter, so check with a trusted adult or your bank before opening anything.

You can start learning right now for free. Pick a few companies you already know, the ones behind your phone, your shoes, or your favorite food, and follow how their stock prices change over a year. Read why they went up or down. That's how real investors build judgment.

## Remember this

- **Saving** is for short-term needs. **Investing** is for long-term growth, with risk.
- **Compound growth** means earnings start earning too, and time is the biggest driver.
- The **rule of 72** estimates how long money takes to double.
- **Stocks**, **bonds**, and **funds** carry different levels of risk.
- **Diversify** and think long term. Past results don't guarantee future ones.
- **Guaranteed** fast returns are a red flag. Talk with a trusted adult before you invest.`,
      key_points: [
        "Saving keeps money safe for short-term needs; investing aims for long-term growth and can lose value.",
        "Compound growth means earnings start earning too, so the earlier you start, the more time works for you.",
        "The rule of 72 estimates doubling time: divide 72 by the yearly growth rate.",
        "Stocks are ownership in a company, bonds are loans that pay interest, and funds hold many investments at once to spread risk.",
        "Higher possible reward comes with higher risk; diversifying and thinking long term help manage it, and past results don't guarantee future ones.",
        "Guaranteed fast returns, paid hype and pressure to buy now are red flags; teens generally need a parent or guardian for an account, so check with a trusted adult first.",
      ],
      questions: [
        {
          prompt: "What does compound growth mean?",
          options: [
            "Your investment's earnings start earning money too",
            "The bank adds a bonus every time you deposit",
            "Your investment is guaranteed never to lose value",
            "You must add money every month or it disappears",
          ],
          correct_index: 0,
          explanation: "Compounding is growth on top of growth, which is why time matters so much.",
        },
        {
          prompt: "Using the rule of 72, about how long does it take money to double at 8 percent a year?",
          options: ["About 4 years", "About 9 years", "About 18 years", "About 72 years"],
          correct_index: 1,
          explanation: "72 divided by 8 is 9, so about 9 years.",
        },
        {
          prompt: "Someone online promises to double your money in a week, guaranteed. What's the best response?",
          options: [
            "Send a small amount first to test it",
            "Ask them for screenshots of other people's results",
            "Treat it as a red flag and walk away",
            "Send money quickly before the offer ends",
          ],
          correct_index: 2,
          explanation: "Real investments don't guarantee fast, huge returns. That promise is a classic sign of a scam.",
        },
        {
          prompt: "Why does diversifying help?",
          options: [
            "It guarantees you'll make money",
            "It means you only own one company",
            "It removes all risk from investing",
            "Spreading money out means one bad investment hurts less",
          ],
          correct_index: 3,
          explanation: "Diversifying lowers risk by not depending on any single company or idea. It doesn't remove risk completely.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-micro-business",
      title: "Plan your micro-business",
      topic: "money",
      summary: "Pick a product or service, add up your costs, set a price, find your profit and break-even point, and write a one-page plan.",
      est_minutes: 11,
      body: `## What a micro-business is

A **micro-business** is a very small business, often just you. You sell a product or service, keep track of the money, and learn by doing. A lot of big companies started exactly this way.

Let's plan one step by step. We'll use one example the whole way through: an interior car cleaning service for neighbors and family.

## Step 1: Pick your product or service

Good first businesses usually:

- Use a skill you already have or can learn quickly
- Don't need a lot of money to start
- Solve a real problem for people near you

Ask yourself two questions. What do people around me need that they don't have time for? What do people already ask me to help with?

Example: Plenty of busy parents never have time to clean the inside of their cars. You're good at detail work and you don't mind getting your hands dirty.

## Step 2: Know your costs

There are two kinds of costs.

- **Startup costs** are one-time costs to get going. Example: a small vacuum, brushes, and microfiber towels, about $80 total.
- **Cost per sale**, also called **variable cost**, is what each sale uses up. Example: cleaner, wipes, and an air freshener cost about $4 per car.

Write every cost down. Owners who guess almost always guess too low.

## Step 3: Set your price

Your price has to do three things: cover your cost per sale, pay you fairly for your time, and still be something customers are willing to pay. Look up what others charge nearby so you know the range.

Example: Professional detailing near you costs a lot more, but you're offering a simpler, quicker clean. You set your price at $25 per car.

## Step 4: Figure out your profit

**Revenue** is all the money customers pay you. **Profit** is what's left after your costs.

Profit per car = price minus cost per sale = $25 minus $4 = $21.

Now the startup costs. How many cars until you've earned back the $80 you spent on equipment? Divide $80 by $21 and you get about 3.8. So after 4 cars, you've paid off your equipment. That's your **break-even point**. Every car after that is profit.

If you clean 6 cars a month after breaking even, that's 6 times $21, or $126 in profit a month. Want more? You can raise your price, lower your costs, or find more customers. Every business owner works those same three levers.

## Step 5: Find customers, safely

- **Start close.** Family, neighbors, and people at your church or community center already know and trust you.
- **Make it easy to say yes.** A simple flyer or post with your service, your price, and how to book.
- **Earn word of mouth.** Do great work and ask happy customers to tell a friend. That's the strongest marketing a small business has.
- **Stay safe.** Work for people you or your family know, and always tell a parent or guardian where you'll be and when you'll be back.

## Step 6: Keep score

Track every sale and every cost in a notebook or spreadsheet. Keep business money separate from personal money if you can. Remember that business income may be taxable. Ask a trusted adult about the rules for your situation, and check whether your city has any permit rules for what you plan to sell.

## Your one-page plan

Put your whole business on one page:

1. **Business name** and one sentence about what you do
2. **Customers**: who will buy, and why
3. **Startup costs**: each item and the total
4. **Cost per sale**
5. **Price**, and why you chose it
6. **Profit per sale** and your **break-even point**
7. **How you'll find customers**
8. **Goal**: how many sales per month for the next three months
9. **Safety and payments**: who knows where you'll be, and how customers will pay you

Bring it to your mentor. A good plan gets better when someone asks hard questions about it. And if you can't answer one yet, that's not a problem. It's your next thing to figure out.

## Remember this

- A **micro-business** is a very small business you run yourself.
- **Startup costs** are one-time. **Cost per sale** happens every time you sell.
- **Profit** is **revenue** minus costs.
- Your **break-even point** is how many sales it takes to earn back your startup costs.
- To grow profit, raise your price, lower your costs, or find more customers.
- Keep records, stay safe, and put the whole plan on one page.`,
      key_points: [
        "A micro-business is a very small business, often just you, selling a product or service and tracking the money.",
        "Startup costs are one-time costs to get going; cost per sale (variable cost) is what each sale uses up.",
        "A good price covers your cost per sale, pays you fairly for your time, and is something customers will pay.",
        "Profit is revenue minus costs; profit per sale is price minus cost per sale.",
        "The break-even point is how many sales it takes to earn back your startup costs; every sale after that is profit.",
        "A one-page plan covers what you sell, to whom, your costs, price, profit, break-even point, how you'll find customers, goals and safety.",
      ],
      questions: [
        {
          prompt: "You sell bracelets for $8 each, and the materials for each one cost $3. What's your profit per bracelet?",
          options: ["$11", "$8", "$5", "$3"],
          correct_index: 2,
          explanation: "Profit per sale is price minus cost per sale: $8 minus $3 is $5.",
        },
        {
          prompt: "Your startup costs are $60 and you make $5 profit on each sale. How many sales until you break even?",
          options: ["5", "12", "30", "60"],
          correct_index: 1,
          explanation: "$60 divided by $5 per sale is 12 sales.",
        },
        {
          prompt: "For a lawn mowing business, which of these is a startup cost?",
          options: [
            "Buying a used lawn mower",
            "Gas used to mow each yard",
            "Trash bags for each customer's clippings",
            "A bottle of water during each job",
          ],
          correct_index: 0,
          explanation: "The mower is a one-time purchase to get started. The others are used up with each job.",
        },
        {
          prompt: "What's the difference between revenue and profit?",
          options: [
            "They mean the same thing",
            "Profit is what customers pay; revenue is what's left",
            "Revenue only counts cash payments",
            "Revenue is all the money customers pay; profit is what's left after costs",
          ],
          correct_index: 3,
          explanation: "Revenue is money coming in. Profit is what you keep after paying your costs.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-paths-after-high-school",
      title: "Why college, and which path",
      topic: "school",
      summary: "Four-year universities, community colleges, technical schools and apprenticeships, and how to choose the right path for you.",
      est_minutes: 9,
      body: `## Why keep learning after high school

Education after high school opens doors. On average, people with a college degree or a skilled trade credential earn more over their lifetimes and are less likely to be out of work than people with only a high school diploma. Averages aren't promises, but that pattern has held for a long time.

It isn't only about money. College and training programs build skills, confidence, and connections. You meet people who can open doors for you later. You find out what you're good at and what you want to do with it.

There isn't one right path. There's the right path for you, and there are several good ones to choose from.

## Four-year colleges and universities

A four-year school awards a **bachelor's degree**, like a BA or BS, usually after about four years of full-time study.

- **Public universities** are run by the state and usually cost less for students who live in that state. In California, that includes the University of California campuses, like UC Riverside, and the California State University campuses, like Cal State San Bernardino and Cal Poly Pomona.
- **Private colleges** have a higher listed price, but many give generous financial aid, so the price a family actually pays can be much lower than the sticker.
- There are also **HBCUs** (historically Black colleges and universities), religious colleges, arts schools, and colleges built around particular missions.

A four-year school is a strong fit if you want a career that usually calls for a bachelor's degree, like engineering, accounting, or teaching, or if you might want graduate school later.

## Community colleges

A **community college** offers two-year **associate degrees**, career certificates, and classes you can transfer to a four-year school. Tuition is usually much lower than at a university. Some states, including California, have programs that can cover tuition for eligible students.

Many students start at a community college, take their general classes for less, and then **transfer** to a university to finish a bachelor's degree. Many states have agreements that make transferring smoother. In California, for example, community college students can earn an associate degree for transfer, which is designed to help them move on to a Cal State campus.

Community college is also a smart place to explore if you're not sure yet what you want to study.

## Technical and trade schools

A **technical school** or **trade school** trains you for a specific skilled job: electrician, welder, auto technician, heating and air conditioning, medical assistant, IT support, and many more. Programs can take a few months to two years. Many community colleges offer these programs too.

**Apprenticeships** let you earn a paycheck while you learn a trade from experienced workers, usually combined with classroom training. Many skilled trades are in demand, and some pay very well.

## Choosing your path

Ask yourself:

- What do I enjoy, and what am I good at?
- What careers interest me, and what training do they usually need?
- How do I learn best: in a classroom, hands-on, or both?
- What can my family afford, and what financial aid could I get?

In the Senior Division, your mentor is a professional in a career you're curious about. Ask him what training he needed, how he chose his path, and what he'd do differently. Ask your school counselor too. The more real people you hear from, the clearer your own picture gets.

## Keep every door open

You don't have to decide everything now. But the choices you make in high school decide which paths are still open when you do. Taking strong classes and keeping your grades up means a four-year university, a community college, and a technical program all stay on the table. Letting grades slide can quietly close some of those doors before you've even looked through them.

## Remember this

- On average, more education after high school means higher earnings and steadier work, though averages aren't promises.
- **Four-year schools** award **bachelor's degrees**. Public schools usually cost less for in-state students.
- **Community colleges** offer associate degrees, certificates, and a lower-cost path to **transfer**.
- **Technical schools** and **apprenticeships** train you for skilled jobs, and apprenticeships pay while you learn.
- All of these paths are valid. Choose based on your interests, goals, learning style, and cost.
- Strong grades now keep every path open.`,
      key_points: [
        "On average, education after high school leads to higher lifetime earnings and steadier work, though averages aren't promises.",
        "Four-year colleges award bachelor's degrees; public universities usually cost less for in-state students, and private colleges often give large aid packages.",
        "Community colleges offer associate degrees, certificates and a lower-cost route to transfer to a university.",
        "Technical and trade schools train for specific skilled jobs, and apprenticeships let you earn a paycheck while you learn a trade.",
        "Four-year, community college and technical paths are all valid; the right one depends on your interests, goals, learning style and cost.",
        "Strong classes and grades in high school keep every path open, even before you've decided.",
      ],
      questions: [
        {
          prompt: "A student takes general classes at a community college and then moves to a university to finish a bachelor's degree. What is this called?",
          options: ["Dropping out", "Transferring", "Early decision", "An apprenticeship"],
          correct_index: 1,
          explanation: "Transferring is a common, lower-cost path to a bachelor's degree.",
        },
        {
          prompt: "Which path lets you earn a paycheck while you learn a skilled trade?",
          options: [
            "An apprenticeship",
            "A private four-year college",
            "A study abroad program",
            "A gap year with no plans",
          ],
          correct_index: 0,
          explanation: "Apprentices are paid to work and learn alongside experienced tradespeople.",
        },
        {
          prompt: "A private college lists a very high price on its website. What should you keep in mind?",
          options: [
            "Every student pays the full listed price",
            "Private colleges never offer financial aid",
            "Many private colleges give large aid packages, so the actual price can be much lower",
            "Private colleges are always cheaper than public ones",
          ],
          correct_index: 2,
          explanation: "The sticker price often isn't what families pay after grants and scholarships.",
        },
        {
          prompt: "You aren't sure yet which path you want after high school. What's the smartest move right now?",
          options: [
            "Take the easiest classes possible until you decide",
            "Wait until senior year to think about grades",
            "Pick a path now and never change it",
            "Keep taking strong classes and earning good grades so every path stays open",
          ],
          correct_index: 3,
          explanation: "Strong grades and classes keep four-year, community college and technical options all available.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-grades-classes-gpa",
      title: "Grades, classes and your GPA",
      topic: "school",
      summary: "How GPA works, why your class choices matter, and the habits that raise grades.",
      est_minutes: 9,
      body: `## What a GPA is

Your **GPA**, or grade point average, turns all your grades into one number. On the most common scale:

- A = 4 points
- B = 3 points
- C = 2 points
- D = 1 point
- F = 0 points

Add up the points for each class, then divide by the number of classes. Say you took four classes and earned an A, a B, a B and a C. That's 4 + 3 + 3 + 2 = 12 points. Divide by 4 classes, and your GPA is 3.0.

Some schools use plus and minus grades, which shift the points a little up or down.

## Weighted and unweighted

An **unweighted GPA** uses the regular 4-point scale for every class. A **weighted GPA** gives extra credit for harder classes, like honors, **AP** (Advanced Placement), or **IB** (International Baccalaureate) courses. At many schools, an A in an AP class counts as a 5 instead of a 4.

Colleges calculate GPA in different ways, and some recalculate it using only certain classes. You don't need to memorize every formula. Focus on earning strong grades in challenging classes.

## The classes you take

Colleges look at more than your grades. They look at whether you challenged yourself. A B in a tough class can sometimes say more than an A in an easy one. But a schedule full of hard classes with failing grades doesn't help either. Aim for the most challenging schedule where you can still do well.

Many colleges expect a certain set of courses. In California, the UC and CSU systems require a list often called the **A-G requirements**: history, English, math, lab science, a language other than English, visual and performing arts, and a college-prep elective. Other states and colleges have their own lists. Meet with your school counselor early, ideally in ninth grade, to make sure your schedule is on track.

Some high schools also offer **dual enrollment**, where you take community college classes for college credit while still in high school, often at no cost. Ask your counselor whether it's available to you.

## The upward trend

Colleges notice your **grade trend**. A student who struggled in ninth grade and got stronger every year shows something real: growth, grit, and maturity. If you've had a hard stretch, it's not too late. Your next semester is a chance to show where you're headed.

## Habits that raise grades

Grades usually follow habits more than talent.

- **Use a planner or calendar.** Write down every assignment and test the day you hear about it.
- **Break big projects into pieces.** A paper due in two weeks becomes several small tasks on different days.
- **Study in short, focused blocks.** Put your phone in another room. A focused half hour beats two distracted hours.
- **Test yourself.** Rereading notes feels productive, but quizzing yourself or explaining the material out loud helps it stick much better.
- **Ask for help early.** Talk to your teacher after class, go to tutoring, or join a study group before you fall behind, not after.
- **Turn everything in.** Missing assignments drag a grade down faster than a few low scores.

## Keep an eye on it

Most schools have an online portal where you can see your grades and any missing work. Check it every week. Share it with your mentor and your family. Problems are much easier to fix when they're small, and a missing assignment caught on Monday can still be turned in.

## Remember this

- **GPA** averages your grades on a scale where an A is usually 4 points.
- A **weighted GPA** gives extra credit for honors, AP, or IB classes.
- Colleges look at how challenging your classes are, not just your grades.
- In California, UC and CSU require the **A-G** courses. Meet with your counselor early.
- An **upward trend** shows growth, and colleges notice it.
- Plan ahead, quiz yourself, ask for help early, and check your grades every week.`,
      key_points: [
        "GPA averages your grades on a scale where an A is usually 4 points, a B 3, a C 2, a D 1 and an F 0.",
        "A weighted GPA gives extra credit for harder classes like honors, AP and IB; colleges may recalculate GPA their own way.",
        "Colleges look at how challenging your classes are; aim for the hardest schedule where you can still do well.",
        "In California, the UC and CSU systems require a set of courses called the A-G requirements; meet with your counselor early.",
        "An upward grade trend shows growth, and colleges notice it.",
        "Grades follow habits: plan ahead, study in focused blocks, quiz yourself, ask for help early and turn everything in.",
      ],
      questions: [
        {
          prompt: "You earned an A, an A, a B and a C on the usual 4-point scale. What's your GPA?",
          options: ["3.0", "3.5", "3.25", "4.0"],
          correct_index: 2,
          explanation: "4 + 4 + 3 + 2 = 13 points, divided by 4 classes, is 3.25.",
        },
        {
          prompt: "What makes a GPA weighted?",
          options: [
            "Harder classes like honors or AP get extra points",
            "Only your senior year grades count",
            "Physical education counts double",
            "Teachers add points for good behavior",
          ],
          correct_index: 0,
          explanation: "Weighted GPAs reward challenging courses, often counting an A as a 5 instead of a 4.",
        },
        {
          prompt: "Which study habit usually helps you remember material best?",
          options: [
            "Rereading your notes several times",
            "Studying with your phone next to you",
            "Cramming the whole night before the test",
            "Quizzing yourself or explaining the material out loud",
          ],
          correct_index: 3,
          explanation: "Testing yourself makes your brain pull the information back out, which helps it stick.",
        },
        {
          prompt: "You had a rough ninth grade year but improved every year after. How do colleges tend to see that?",
          options: [
            "They only care about ninth grade",
            "They notice the upward trend as a sign of growth",
            "They ignore grades from before senior year",
            "They automatically reject anyone with a low grade",
          ],
          correct_index: 1,
          explanation: "An upward trend shows growth and maturity, which admissions readers notice.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-sat-act-basics",
      title: "SAT and ACT basics",
      topic: "school",
      summary: "What the SAT and ACT are, how testing policies vary from school to school, and how to prepare without spending a fortune.",
      est_minutes: 9,
      body: `## What these tests are

The **SAT** and the **ACT** are standardized tests. Every student takes the same kind of test under the same rules, so colleges can compare students from different high schools. Most students take one or both in their junior or senior year.

- The **SAT** covers reading and writing, plus math. It's scored from 400 to 1600, and it's now taken on a computer or tablet.
- The **ACT** covers English, math, and reading, with a science section that's optional for many students. Its main score, called the composite, ranges from 1 to 36.

Test formats change from time to time, so check the official College Board and ACT websites for the latest details.

Colleges that use test scores generally accept either test. Neither one is easier. Some students simply do better on one than the other, so it can be worth trying a practice test of each.

## Testing policies vary a lot

Colleges handle test scores in very different ways:

- **Test-required**: you must send a score.
- **Test-optional**: you choose whether to send one. If your score is strong for that school, it may help. If not, you can leave it off.
- **Test-free**, sometimes called **test-blind**: the school doesn't look at scores for admission at all, even if you send them.

For example, the University of California and California State University systems have not used SAT or ACT scores in admission decisions in recent years. Meanwhile, some colleges that went test-optional have started requiring scores again. Policies change, so always check each school's admissions website, and check again before you apply.

Even at schools that don't use scores for admission, a score can sometimes matter for other things, like certain scholarships or placement into classes.

## The PSAT

The **PSAT** is a practice version of the SAT, often taken in 10th or 11th grade, and many schools offer it during the school day. In 11th grade, the PSAT/NMSQT can also qualify high scorers for National Merit Scholarship recognition. Your PSAT results show your strengths and weak spots before the real thing.

## Preparing without spending a fortune

Test prep doesn't have to cost a lot of money.

- **Use free official practice.** The College Board, which makes the SAT, offers free full-length practice tests. ACT offers free practice materials on its website too.
- **Start with a full practice test.** It shows where you are and what to focus on.
- **Work on weak spots.** Go over every question you missed and figure out why you missed it.
- **Practice with real timing.** Pacing matters a lot on these tests.
- **Spread it out.** A little prep several times a week for a couple of months beats cramming the weekend before.

The Senior Division includes test prep support. Use it.

## Fee waivers

Taking a test costs money, but many students qualify for **fee waivers** that cover the cost, often based on family income or programs like free or reduced-price school lunch. An SAT fee waiver can also come with college application fee waivers at many colleges. Ask your school counselor whether you qualify.

## Test day

- **Register early.** Popular test locations fill up.
- **Know what to bring.** Usually an approved photo ID, your admission ticket, and an approved calculator. Check the official list.
- **Rest and eat.** Get a full night of sleep and eat breakfast.
- **Keep moving.** If a question stumps you, move on and come back to it.
- **Answer everything.** Neither test currently takes points off for wrong answers, so don't leave questions blank.

## Taking it again

Many students take the SAT or ACT more than once, and scores often improve the second time. Some colleges use your best section scores across different test dates, which is called **superscoring**. Check each college's policy.

## Remember this

- The **SAT** is scored 400 to 1600. The **ACT** composite is scored 1 to 36. Colleges that use scores accept either.
- Schools can be **test-required**, **test-optional**, or **test-free**. Check each school's current policy.
- The **PSAT** is practice for the SAT and can lead to National Merit recognition.
- Start with a full practice test, then work on weak spots using free official materials.
- Ask your counselor about **fee waivers**.
- Many students test more than once. Some colleges **superscore**.`,
      key_points: [
        "The SAT (scored 400 to 1600) and ACT (composite scored 1 to 36) are standardized tests, and colleges that use scores generally accept either one.",
        "Schools can be test-required, test-optional or test-free, and policies change, so check each school's admissions website.",
        "The UC and CSU systems have not used SAT or ACT scores in admission decisions in recent years.",
        "The PSAT is practice for the SAT, and the 11th grade PSAT/NMSQT can lead to National Merit Scholarship recognition.",
        "Free official practice tests, focusing on weak spots and practicing with real timing make prep effective without high cost.",
        "Fee waivers can cover test costs for eligible students; ask your school counselor.",
      ],
      questions: [
        {
          prompt: "A college says it's test-optional. What does that mean?",
          options: [
            "You must send an SAT or ACT score",
            "You can choose whether to send a score",
            "The college won't look at scores even if you send them",
            "You must take both the SAT and the ACT",
          ],
          correct_index: 1,
          explanation: "Test-optional means sending a score is your choice. Test-free schools don't look at scores at all.",
        },
        {
          prompt: "What's the score range for the SAT?",
          options: ["1 to 36", "0 to 100", "400 to 1600", "200 to 800"],
          correct_index: 2,
          explanation: "The SAT is scored from 400 to 1600. The ACT composite runs from 1 to 36.",
        },
        {
          prompt: "What's the best first step when you start preparing for the SAT or ACT?",
          options: [
            "Take a full practice test to see where you stand",
            "Buy the most expensive prep course you can find",
            "Wait until the night before and cram",
            "Memorize vocabulary lists only",
          ],
          correct_index: 0,
          explanation: "A full practice test shows your starting point and what to focus on.",
        },
        {
          prompt: "Your family is worried about the cost of taking the SAT. Who should you ask about a fee waiver?",
          options: [
            "A test prep company",
            "A classmate",
            "The college you want to attend",
            "Your school counselor",
          ],
          correct_index: 3,
          explanation: "School counselors can tell you whether you qualify for a fee waiver and how to get one.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-applications-and-essays",
      title: "Applications and essays",
      topic: "school",
      summary: "What goes into a college application, how deadlines and decision types work, and how to write an essay that sounds like you.",
      est_minutes: 10,
      body: `## What goes into an application

Most college applications include:

- **Personal information** about you and your family
- **Your transcript**, the record of your classes and grades, sent by your school
- **Test scores**, if the college uses them and you choose to send them
- **Activities**: clubs, sports, jobs, family responsibilities, volunteering, and programs like this one
- **Essays** or short answer questions
- **Letters of recommendation** from teachers or counselors, at many schools
- **An application fee**, which can often be waived if your family qualifies

## Where you apply

Many colleges accept the **Common App**, one application you can send to many schools at once. Some systems use their own. In California, the UC campuses share one application and the CSU campuses share another. Community colleges usually have a short, simple application.

## Deadlines and decision types

- **Regular decision** is the standard deadline, often between November and February of senior year.
- **Early action** means you apply early and hear back early, and you aren't required to attend if you're accepted.
- **Early decision** means you apply early, and if you're accepted, you've agreed to attend. Only apply early decision if you're sure, and talk it over with your family first, because you'll have less chance to compare financial aid offers.
- **Rolling admission** means the school reviews applications as they arrive, so applying earlier is often better.

Put every deadline in one calendar. Missing a deadline can end your chances at a school no matter how strong your application is.

## Activities count, including real life

You don't need a long list of fancy clubs. Colleges want to see what you committed to and what you did with it. Working a job, caring for younger brothers and sisters, or helping with a family business all count, and they show responsibility. Mentoring younger kids, leading a team, and starting a business count too.

Describe what you did with real details. "Trained three new employees on the register" says more than "Worked at a restaurant."

## Writing your essay

The **personal essay** is your chance to speak directly to the person reading your application. It isn't about big words. It's about showing who you are.

- **Pick a specific moment, not your whole life.** A small, real story often works better than a big, general one.
- **Show, don't just tell.** Instead of writing "I'm hardworking," describe the early shifts before school and what they cost you.
- **Reflect.** Explain what the experience taught you or how it changed you. That's the part readers remember.
- **Write in your own voice.** Read it out loud. If it doesn't sound like you, revise it.
- **Revise more than once.** Strong essays usually go through several drafts.
- **Get feedback.** Ask your mentor, an English teacher, or a counselor to read it. Then ask them one question: what did you learn about me?

## Your words, not a machine's

Many colleges state that your essays must be your own work, and some applications ask you to confirm that when you submit. Turning in an essay that someone else, or an AI, wrote for you can put your application, or even an admission offer, at risk.

Talking through ideas with people you trust is normal and helpful. So is checking spelling with a tool your school allows. But the story and the words should be yours. Admissions readers want to meet you, not a polished version of nobody.

## Letters of recommendation

Ask teachers who know you well, ideally from core classes in junior year. Ask in person, at least a month before the deadline. Give them a short list of your activities, goals, and anything you'd like them to mention. Thank them afterward, and let them know where you got in.

## Remember this

- Applications usually include your **transcript**, **activities**, **essays**, and often **recommendations** and **test scores**.
- **Early decision** is binding. **Early action** isn't. Talk with your family before applying early decision.
- Keep every deadline in one calendar.
- Jobs and family responsibilities count as activities. Describe them with real details.
- Strong essays tell a **specific story** with **reflection**, in **your own voice**.
- Ask for recommendations in person, at least a month ahead.`,
      key_points: [
        "Most applications include your transcript, activities and essays, and many include recommendations, test scores and a fee that can often be waived.",
        "Early decision is binding if you're accepted; early action lets you hear early without committing; rolling admission reviews applications as they arrive.",
        "Missing a deadline can end your chances at a school, so keep every deadline in one calendar.",
        "Jobs, family responsibilities and mentoring count as activities; describe them with specific details.",
        "A strong personal essay tells a specific story, shows instead of tells, reflects on what it meant, and sounds like you.",
        "Many colleges require that essays be your own work; ask for recommendations in person at least a month ahead.",
      ],
      questions: [
        {
          prompt: "What's the key difference between early decision and early action?",
          options: [
            "Early decision is binding if you're accepted; early action is not",
            "Early action is binding; early decision is not",
            "Early decision is only for community colleges",
            "There's no difference",
          ],
          correct_index: 0,
          explanation: "With early decision, you agree to attend if accepted, so be sure and talk with your family first.",
        },
        {
          prompt: "Which essay approach is usually strongest?",
          options: [
            "Listing every award you've ever won",
            "Using the biggest vocabulary words you can find",
            "Telling one specific story and reflecting on what it taught you",
            "Writing what you think the college wants to hear",
          ],
          correct_index: 2,
          explanation: "A specific moment plus honest reflection shows readers who you really are.",
        },
        {
          prompt: "You work 15 hours a week at your family's business. Should it go on your application?",
          options: [
            "No, family businesses don't count",
            "Only if you're paid more than minimum wage",
            "No, colleges only care about school clubs",
            "Yes, describe it as an activity with specific details",
          ],
          correct_index: 3,
          explanation: "Work and family responsibilities show commitment and responsibility, and colleges value them.",
        },
        {
          prompt: "When should you ask a teacher for a letter of recommendation?",
          options: [
            "The night before the deadline, by text",
            "In person, at least a month before the deadline",
            "After you've already submitted the application",
            "Only after you've been accepted",
          ],
          correct_index: 1,
          explanation: "Asking in person and early gives your teacher time to write a strong letter.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-paying-for-college",
      title: "Scholarships and financial aid",
      topic: "school",
      summary: "Sticker price and net price, grants versus loans, the FAFSA in plain terms, and how to find scholarships.",
      est_minutes: 10,
      body: `## The sticker price and the real price

Every college lists a **cost of attendance**: tuition, fees, housing, food, books, transportation, and personal costs. That's the sticker price. What your family actually pays after financial aid is called the **net price**, and it's often much lower.

Every college has a **net price calculator** on its website. Use it to estimate what you might really pay before you rule a school out because of the sticker.

## Types of financial aid

- **Grants** are money you usually don't pay back, often based on financial need. The federal **Pell Grant** is one example. Many states have their own grants too, like the **Cal Grant** in California.
- **Scholarships** are money you don't pay back, awarded for grades, talents, leadership, service, background, career goals, and much more.
- **Work-study** is a part-time job, often on campus, that helps you earn money for school costs.
- **Loans** are money you borrow and must pay back, with interest.

A good order to follow: take free money first (grants and scholarships), then earned money (work-study), and borrow only what you truly need.

## Loans: understand before you sign

Federal student loans, which you get through the FAFSA, usually have lower interest rates and more flexible repayment options than private loans from banks. Borrowing for school can be a smart investment, but too much debt can follow you for years.

Before you accept any loan, ask: How much will I owe in total? What will my monthly payment be after I graduate? What do people in my planned career usually earn? A trusted adult or the college's financial aid office can help you think it through.

## The FAFSA

The **FAFSA**, the **Free Application for Federal Student Aid**, is the main form for federal aid. Many states and colleges use it to award their own aid too. Key things to know:

- **It's free.** The official site is StudentAid.gov. If a website charges you to file the FAFSA, it isn't the official one.
- **Timing.** You file during your senior year for aid starting the next fall. The form usually opens in the fall, and you file again for each year of college.
- **Family information.** You and your parents or guardians each create an account and answer questions about your family's income and situation. Much of the tax information can be pulled in directly from the IRS with your family's permission.
- **File early.** Some aid runs out, so file as soon as you can after the form opens, and check your state's and colleges' deadlines.

Not every student files the FAFSA. Depending on their situation, some students file a state form instead, like the **California Dream Act Application**. Your school counselor can help you figure out which form fits your family, and you can ask privately.

## Your financial aid offer

After you're admitted and your form is processed, each college sends a **financial aid offer** listing what it will give you. Compare offers carefully. Look at how much is grants and scholarships compared to loans. Two offers with the same total can be very different if one is mostly loans you'll have to pay back.

If something in an offer is unclear, or your family's situation has changed, contact the financial aid office and ask.

## Finding scholarships

- **Start close.** Your school counselor and your college's financial aid website are good first stops.
- **Look local.** Community groups, churches, businesses, and local organizations often offer scholarships with fewer applicants, which means better odds.
- **Never pay.** Use free scholarship search sites, but never pay a fee to apply for a scholarship or to have someone "find" scholarships for you. Real scholarships don't charge you to apply.
- **Reuse your work.** Keep one document with your basic information, activities, and a few essays you can adapt.
- **Apply to many.** Small scholarships add up.

The Senior Division holds financial aid workshops for families. Bring a parent or guardian. These forms are easier when you do them together.

## Remember this

- **Net price** is what you pay after aid. Use each college's **net price calculator**.
- **Grants** and **scholarships** don't need to be paid back. **Loans** do, with interest.
- The **FAFSA** is free at StudentAid.gov. File early in your senior year.
- Some students file a state form like the **California Dream Act Application** instead. Ask your counselor.
- Compare aid offers by how much is free money versus loans.
- Never pay to apply for a scholarship.`,
      key_points: [
        "The sticker price is a college's full cost of attendance; the net price is what you pay after aid, and every college has a net price calculator.",
        "Grants and scholarships usually don't need to be paid back; work-study is earned; loans must be repaid with interest.",
        "Federal student loans usually have lower rates and more flexible repayment than private loans, but borrow only what you need.",
        "The FAFSA is free at StudentAid.gov, is filed in senior year for the next fall, and is used for federal and many state and college aid.",
        "Some students file a state form, like the California Dream Act Application, instead of the FAFSA; a counselor can help you choose.",
        "Compare aid offers by grants and scholarships versus loans, and never pay a fee to apply for a scholarship.",
      ],
      questions: [
        {
          prompt: "Which type of financial aid must be paid back?",
          options: ["A Pell Grant", "A scholarship", "A student loan", "A Cal Grant"],
          correct_index: 2,
          explanation: "Loans are borrowed money and must be repaid with interest. Grants and scholarships usually don't.",
        },
        {
          prompt: "A website asks for $50 to file your FAFSA. What should you do?",
          options: [
            "Don't pay. The FAFSA is free on the official site, StudentAid.gov",
            "Pay it, because the FAFSA always costs $50",
            "Pay half now and half later",
            "Skip the FAFSA entirely",
          ],
          correct_index: 0,
          explanation: "The FAFSA is free. Sites that charge to file it aren't the official one.",
        },
        {
          prompt: "Two colleges each offer $20,000 in aid. College A gives $15,000 in grants and $5,000 in loans. College B gives $5,000 in grants and $15,000 in loans. Which offer will likely cost you less in the long run?",
          options: [
            "College B, because loans are better than grants",
            "They cost exactly the same",
            "It's impossible to tell",
            "College A, because more of the aid doesn't need to be paid back",
          ],
          correct_index: 3,
          explanation: "Grants don't have to be repaid, so the offer with more grant money leaves you with less debt.",
        },
        {
          prompt: "What is a net price calculator for?",
          options: [
            "Calculating your GPA",
            "Estimating what you might actually pay at a college after aid",
            "Figuring out your SAT score",
            "Comparing the size of college campuses",
          ],
          correct_index: 1,
          explanation: "It estimates your real cost after grants and scholarships, which is often much less than the sticker price.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      key: "bie-campus-visits",
      title: "Making the most of a campus visit",
      topic: "school",
      summary: "Ways to visit, what to look for on campus, the questions to ask, and what to do afterward.",
      est_minutes: 9,
      body: `## Why visit

A campus visit helps you answer a question no website can: can I see myself here? You'll get a feel for the size, the people, the energy, and the surroundings. Sometimes a school you loved online feels wrong in person. Sometimes a school you'd never thought about feels like home the moment you walk in.

## Ways to visit

- **Official tours**, often led by current students, plus information sessions with admissions staff. Most colleges let you sign up online.
- **Group trips** with your school or a program like this one.
- **Open houses** and special visit days.
- **Virtual tours**, when you can't get there in person. Many colleges post them on their websites.
- **On your own.** Many campuses are open to walk around. Check visitor parking and rules first.

## Before you go

- Look over the school's website. Know a few majors, programs, or clubs you might be interested in.
- Write down three to five questions you really want answered.
- Check whether you need to register for a tour or information session.
- Wear comfortable shoes. You'll walk a lot.

## What to look for

- **Classrooms and labs.** Do they look modern and well kept? Do classes seem small or huge? If you get the chance, sit in on a class.
- **Students.** Do people seem friendly and engaged? Do you see students who share your interests or come from backgrounds like yours?
- **Support.** Where are the tutoring center, the career center, and the counseling center? Are there programs for first-generation college students, or for students of color?
- **Housing and food.** Where do first-year students live? What are the dining options?
- **Surroundings.** Is the campus in a city, a suburb, or a small town? How would you get around? How far is it from home?
- **Your gut.** Notice how you feel. Can you picture yourself walking to class here?

## Questions to ask

**To admissions staff or tour guides:**

- What do you look for in applicants?
- What share of students graduate in four years? In six years?
- What kinds of financial aid and scholarships are common here?
- How easy is it to get into the classes you need?

**To current students:**

- What do you wish you'd known before coming here?
- What do students do on weekends?
- Is it easy to get help from professors?
- What's the hardest part about being a student here?

**At a community college or technical school, also ask:**

- How many students transfer to four-year schools, and where do they go?
- How many students in this program find jobs in their field after finishing?
- Does the program include internships, apprenticeships, or hands-on training?

## Make a good impression

You're visiting them, but they may remember you too. Show up on time, put your phone away during sessions, and ask real questions. Introduce yourself to admissions staff with a handshake. If you meet an admissions representative, a short thank-you email afterward is a nice touch.

## After the visit

Write notes the same day while it's fresh: what you liked, what you didn't, and how it felt. Take a few photos to jog your memory. After several visits, schools start to blur together, and your notes will be the only thing that keeps them straight.

Then compare your notes side by side and talk them over with your mentor and your family. Which school made you want to come back? That feeling is worth paying attention to.

## Remember this

- A visit helps you answer whether you can see yourself at a school.
- You can visit through **tours**, **group trips**, **open houses**, **virtual tours**, or on your own.
- Look at academics, students, **support services**, housing, surroundings, and how it feels.
- Ask admissions staff about graduation rates and aid. Ask students what they wish they'd known.
- At community colleges and technical schools, ask about transfer and **job placement**.
- Take notes the same day and compare schools side by side.`,
      key_points: [
        "A campus visit helps you answer whether you can see yourself at a school, which websites and photos can't show.",
        "You can visit through official tours, group trips, open houses, virtual tours, or by walking the campus on your own.",
        "Look at classrooms, students, support services like tutoring and career centers, housing, surroundings and how the place feels to you.",
        "Ask admissions about graduation rates and financial aid, and ask current students what they wish they'd known.",
        "At community colleges and technical schools, ask about transfer rates, job placement and hands-on training.",
        "Write notes the same day and compare schools side by side with your mentor and family.",
      ],
      questions: [
        {
          prompt: "You're interested in a college that's too far away to visit right now. What's a good option?",
          options: [
            "Rule the college out",
            "Take the college's virtual tour and join an online information session",
            "Apply without learning anything about it",
            "Only read reviews on social media",
          ],
          correct_index: 1,
          explanation: "Many colleges offer virtual tours and online sessions so you can learn about them from home.",
        },
        {
          prompt: "Which question helps you learn about academic support on campus?",
          options: [
            "Where is the tutoring center, and how do students use it?",
            "What's the best restaurant near campus?",
            "What color are the school's sports uniforms?",
            "How big is the football stadium?",
          ],
          correct_index: 0,
          explanation: "Asking about tutoring shows you what help is available when classes get hard.",
        },
        {
          prompt: "Why should you write notes on the same day as a campus visit?",
          options: [
            "Colleges require visitors to turn in notes",
            "Notes count as part of your application",
            "After several visits, schools start to blur together",
            "So you can post them online",
          ],
          correct_index: 2,
          explanation: "Fresh notes help you remember what made each school different.",
        },
        {
          prompt: "You're visiting a technical school's auto technology program. Which question is especially useful?",
          options: [
            "How many students live in dorms?",
            "What's the school's mascot?",
            "How many football games are played each year?",
            "How many students in this program find jobs in the field after finishing?",
          ],
          correct_index: 3,
          explanation: "Job placement tells you how well the program connects students to real work.",
        },
      ],
    },
  ],

  /* ====================================================================== */
  /* Courses                                                                */
  /* ====================================================================== */
  courses: [
    /* ---------------------------------------------------------------------- */
    {
      slug: "money-moves",
      title: "Money Moves",
      summary:
        "Learn to earn, save and grow money early. Your first paycheck, your first budget, your first account, credit, investing, and a business plan of your own.",
      audience: "Senior Division, ages 13 to 17",
      est_minutes: 110,
      pass_threshold: 70,
      offering: {
        delivery: "self_paced",
        schedule_note: "Work through it at your own pace, and go over each part with your mentor.",
      },
      items: [
        {
          kind: "segment",
          title: "Money is a skill",
          body: `Here's something a lot of us never heard growing up: money is a skill. It isn't luck, and it isn't something you either have or you don't. Like a jump shot or a strong essay, you get better at it with reps.

This course is your reps. You'll learn how to earn your first dollars, where your paycheck goes before it reaches you, and how to make a plan for what's left. You'll learn how to keep it safe. Then we'll get into credit and investing, two things that quietly decide how much a man pays for a car or a home. At the end, you'll plan a small business of your own.

Talk through what you learn with your mentor. Bring your questions. Nobody in your corner is going to think less of you for asking.`,
        },
        { kind: "lesson", lesson: "bie-earning-your-first-money" },
        {
          kind: "segment",
          title: "Know where it goes",
          body: `Earning is half the game. The other half is what you do once the money is in your hands.

Plenty of men make good money and stay broke. Plenty of others start with small checks and build something real. The difference usually isn't the size of the paycheck. It's having a plan.

That plan is called a budget. Some people hear that word and think it means never having fun. It doesn't. A budget means you tell your money where to go, instead of wondering at the end of the month where it went. You can budget for shoes, games, and food with your friends. You just decide ahead of time.

Before you start the next lesson, think about what you spent last month. Even a rough guess is a good place to start.`,
        },
        { kind: "lesson", lesson: "bie-budgeting" },
        {
          kind: "segment",
          title: "Build toward something",
          body: `Here's where budgeting starts paying off. Once you know where your money goes, you can point some of it at something bigger: a car, a laptop, a trip, college costs, or the first supplies for a business.

A lot of young men feel like saving is pointless, like the money just sits there doing nothing. What changes that is a target. A number, a date, and a reason. Once you have those, skipping a purchase isn't losing something. It's buying the thing you actually want, a little at a time.

As you go through the next lesson, pick one real goal of your own. Write down the amount and the date. By the end, you'll know exactly what it takes each week to get there.`,
        },
        { kind: "lesson", lesson: "bie-saving-and-goals" },
        {
          kind: "segment",
          title: "Where your money lives",
          body: `You've got income, a plan, and a goal. Now your money needs a home. Cash in a drawer or your pocket doesn't earn anything, can't be replaced if it's lost, and is way too easy to spend.

A bank or credit union account changes that. It also starts your record as someone who handles money well, and that record matters later when you want a car, an apartment, or a loan for school.

Opening your first account can feel like a grown-up move you're not ready for. You're ready. Bring a parent or guardian, bring your questions, and don't sign anything you don't understand. That last part is a rule for the rest of your life, not just for today.`,
        },
        { kind: "lesson", lesson: "bie-banking-basics" },
        {
          kind: "segment",
          title: "Money flips and other traps",
          body: `Let's talk about something you've probably already seen. A post says: send me $50 and I'll flip it into $500 in an hour. There are screenshots, nice cars, and comments from people saying it worked. It's a scam. Every time. Real money doesn't multiply by ten in an hour, and the people in those comments are often fake accounts or part of the setup.

Other traps look different. A stranger sends you money by "mistake" and asks you to send it back. A prize needs a small fee before you can claim it. Someone offers to pay you just to let money move through your account. That last one can get you into serious legal trouble.

Scammers go after young people because they know you're online and want to get ahead. The next lesson, from Forever Forward, covers the habits that keep your accounts and your money locked down.`,
        },
        { kind: "lesson", lesson: "staying-safe-online" },
        {
          kind: "segment",
          title: "Your money reputation",
          body: `Now that your accounts are locked down, let's talk about something that follows you for years: your credit.

You probably can't get a credit card on your own yet, so this might feel far off. It isn't. In just a few years, landlords, car lenders, and others may check your credit before they say yes. A strong credit history can save you a lot of money over your life. A damaged one can take years to repair.

Here's the good part. You get to start with a clean slate, and you get to learn how credit works before you ever use it. Most grown men wish someone had walked them through this before their first card. That's what we're doing now.`,
        },
        { kind: "lesson", lesson: "bie-credit-basics" },
        {
          kind: "segment",
          title: "Make your money work",
          body: `So far, we've talked about money you earn by working. Investing is how money starts earning on its own.

Let me be straight with you. This lesson won't tell you what to buy, and you should be careful with anyone who tells you what to buy and promises it'll pay off. What you'll get is how investing actually works, why starting young is such an advantage, and how to tell real investing from hype.

Your biggest edge isn't a hot tip. It's time. A young man who starts small at 16 can end up ahead of someone who starts much bigger at 35. Let's look at why.`,
        },
        { kind: "lesson", lesson: "bie-investing-basics" },
        {
          kind: "segment",
          title: "Your turn to build",
          body: `You've learned how money comes in, how to plan it, protect it, borrow it wisely, and grow it. Now let's put all of it into something you own.

Seniors in Boyz II Excellence launch businesses. A small business teaches you everything at once: what things cost, what people will pay, how to talk to customers, and how to keep score with real numbers.

It doesn't have to be big. A lawn service, custom designs, tutoring, car cleaning, a reselling hustle. What matters is that you plan it like a real owner. By the end of the next lesson, you'll have a one-page plan you can bring to your mentor and actually start.`,
        },
        { kind: "lesson", lesson: "bie-micro-business" },
        { kind: "sponsor", sponsor: "sample-credit-union" },
        {
          kind: "segment",
          title: "Keep making moves",
          body: `Look at what you can do now. You can read a pay stub and know where every dollar went. You can build a budget, set a savings goal with a real number and a real date, open an account, and spot a money flip scam from across the room. You know what moves a credit score, why time is an investor's best friend, and how to price something so it actually makes money.

That's more than a lot of grown men know. Don't keep it to yourself. Show a younger brother, a cousin, or a Junior Division member how a budget works. Teaching it is how you really learn it.

Take your one-page plan and your savings goal to your mentor this week. Then take the final exam and show what you know.`,
        },
      ],
      pretest: [
        {
          prompt: "What is the name for the pay you actually take home after taxes and other amounts are withheld?",
          options: ["Gross pay", "Net pay", "Overtime pay", "Hourly rate"],
          correct_index: 1,
          explanation: "Net pay is what lands in your account. Gross pay is the total before withholding.",
        },
        {
          prompt: "Which of these is usually a need rather than a want?",
          options: [
            "Bus fare to get to your job",
            "A second pair of the same sneakers",
            "A new game skin",
            "Eating out with friends",
          ],
          correct_index: 0,
          explanation: "Getting to work is something you have to pay for. The others are things you'd like.",
        },
        {
          prompt: "What does a credit score mainly tell lenders?",
          options: [
            "How much money you earn",
            "How good your grades are",
            "How you've handled borrowed money in the past",
            "How much is in your savings account",
          ],
          correct_index: 2,
          explanation: "A credit score sums up your borrowing history, especially whether you paid on time.",
        },
        {
          prompt: "What does compound growth mean?",
          options: [
            "Money that can never lose value",
            "Interest you pay on a loan",
            "Money split evenly between savings and spending",
            "Earnings that start earning money themselves over time",
          ],
          correct_index: 3,
          explanation: "With compounding, growth builds on earlier growth, so time makes a big difference.",
        },
        {
          prompt: "A post promises to flip $50 into $500 in an hour if you send money first. What is it most likely to be?",
          options: [
            "A scam",
            "A smart investment",
            "A bank promotion",
            "A government program",
          ],
          correct_index: 0,
          explanation: "Real money doesn't grow tenfold in an hour. Money flips are scams.",
        },
      ],
      final: [
        {
          prompt: "Your pay stub shows Social Security and Medicare. What are they?",
          options: [
            "Bonuses added to your pay",
            "Amounts withheld from your pay that fund government programs",
            "Fees your bank charges for direct deposit",
            "Money your employer owes you later",
          ],
          correct_index: 1,
          explanation: "Social Security and Medicare are withheld from your pay and help explain why net pay is lower than gross pay.",
        },
        {
          prompt: "You take home $400 a month and decide to save 20 percent. How much goes to savings?",
          options: ["$20", "$40", "$80", "$200"],
          correct_index: 2,
          explanation: "20 percent of $400 is $80.",
        },
        {
          prompt: "Which savings goal is strongest?",
          options: [
            "Save $900 for a used laptop by March 1",
            "Save as much as possible",
            "Stop spending money on stuff",
            "Get a laptop sometime",
          ],
          correct_index: 0,
          explanation: "A specific amount and a deadline let you figure out exactly what to save each week.",
        },
        {
          prompt: "Why should you check your balance before using a debit card?",
          options: [
            "Debit cards stop working after five uses a day",
            "Your employer can see every purchase",
            "Checking your balance raises your credit score",
            "Spending more than you have can lead to a declined purchase or an overdraft fee",
          ],
          correct_index: 3,
          explanation: "A debit card spends money from your account, so overspending can cost you a fee.",
        },
        {
          prompt: "Someone you don't know sends you $100 on a payment app, says it was a mistake, and asks you to send it back. What's the safest move?",
          options: [
            "Send it back right away so they aren't upset",
            "Keep it and spend it",
            "Don't send any money yourself; contact the payment app's support through the app",
            "Send back $50 to split the difference",
          ],
          correct_index: 2,
          explanation: "This is a common scam pattern. Let the app's official support handle it instead of sending money yourself.",
        },
        {
          prompt: "Your credit card has a $500 limit. Which balance is best for your credit utilization?",
          options: ["$50", "$300", "$450", "$500"],
          correct_index: 0,
          explanation: "$50 is 10 percent of the limit. Using a small share of available credit is better for your score.",
        },
        {
          prompt: "Which of these is the biggest red flag about an investment?",
          options: [
            "It holds many companies at once",
            "It's meant for money you won't need for years",
            "It can go up and down in value",
            "Someone guarantees you'll double your money in a week",
          ],
          correct_index: 3,
          explanation: "Real investments carry risk. A guaranteed fast, huge return is a classic scam sign.",
        },
        {
          prompt: "You sell custom phone cases for $12 each. Each one costs $4 to make, and your startup costs were $40. How many sales until you break even?",
          options: ["3", "5", "10", "40"],
          correct_index: 1,
          explanation: "Profit per sale is $12 minus $4, or $8. $40 divided by $8 is 5 sales.",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    {
      slug: "college-bound",
      title: "College Bound",
      summary:
        "A clear plan from now to your acceptance letter: the paths after high school, grades, tests, applications, paying for school, and what to look for when you walk a campus.",
      audience: "Senior Division, ages 13 to 17",
      est_minutes: 95,
      pass_threshold: 70,
      offering: {
        delivery: "self_paced",
        schedule_note: "Work through it at your own pace, and go over each part with your mentor.",
      },
      items: [
        {
          kind: "segment",
          title: "Your plan starts now",
          body: `Every young man in this program hears the same thing from us: your future isn't an accident. It's a plan. This course helps you build yours.

You'll see the different paths after high school, and why a four-year university, a community college, and a technical school are all real roads to a good life. You'll learn how grades and classes shape your options, what the SAT and ACT are, how applications and essays work, how families pay for school, and what to look for when you walk a campus.

It doesn't matter whether you're 13 or 17. Wherever you are right now, there's a next step. Let's find yours.`,
        },
        { kind: "lesson", lesson: "bie-paths-after-high-school" },
        {
          kind: "segment",
          title: "The record you're writing",
          body: `Here's something worth knowing early: colleges look at your whole high school record, not just senior year. Freshman grades count. The classes you choose count. Whether you got stronger over time counts.

That's not meant to scare you. It means every semester is a chance to write a better story. If you've had a rough year, a strong next one shows growth, and admissions readers notice growth.

The Senior Division includes study support and GPA accountability for a reason. Grades are the part of college prep you control every single day. Let's look at how they work and what moves them.`,
        },
        { kind: "lesson", lesson: "bie-grades-classes-gpa" },
        {
          kind: "segment",
          title: "Using AI the honest way",
          body: `Let's be real about something. AI chatbots can write an essay, solve a math problem, and summarize a book in seconds. A lot of students use them. The question is how.

Turning in work an AI wrote as if it's yours is cheating, the same as copying a friend's paper. Schools treat it that way. The rules also change from class to class. Some teachers allow AI for brainstorming or checking your work, and some don't allow it at all. Know your teacher's rules before you use it, and when you're not sure, ask.

Used the right way, AI can be a strong study partner. It can quiz you before a test, explain a concept a different way, or point out where your argument is weak. It should never be your ghostwriter. You don't build skills by watching something else do the work.

The next lesson, from Forever Forward, shows how chatbots come up with answers, and why they're sometimes confidently wrong.`,
        },
        { kind: "lesson", lesson: "how-chatbots-answer" },
        {
          kind: "segment",
          title: "Tests and what they measure",
          body: `Once your grades are on track, standardized tests are usually the next thing people bring up. You've probably heard mixed messages: they matter a lot, they don't matter at all, some schools don't even look at them.

The truth depends on the schools you're interested in. That's why the first rule is simple: check the current policy at every school on your list.

Whether or not you end up sending a score, the skills these tests measure still matter. Reading carefully, writing clearly, and working through math problems under time pressure are skills you'll use in college and well beyond it. Let's look at how the tests work and how to prepare without spending a fortune.`,
        },
        { kind: "lesson", lesson: "bie-sat-act-basics" },
        {
          kind: "segment",
          title: "Telling your story",
          body: `Grades and scores show colleges what you've done. Your application shows them who you are.

Admissions readers go through stacks of applications. The ones they remember have a real person behind them: someone who cares about something, has faced something, and grew from it. You have that story. Maybe it's the job you work to help your family, the younger kids you mentor, the business you started, or the question you're still figuring out.

This is where your own voice matters most. Remember what we said about AI. Your essay should sound like you, because it has to be you. Let's walk through how an application comes together.`,
        },
        { kind: "lesson", lesson: "bie-applications-and-essays" },
        {
          kind: "segment",
          title: "Don't let the price scare you off",
          body: `A lot of families see a college's sticker price and decide right then that it isn't for them. That's a mistake, and I don't want you to make it.

The price on a college's website isn't what most students pay. Grants, scholarships, and work-study can bring the cost down a lot, and some students pay little or nothing in tuition. But you only get that help if you apply for it.

The next lesson covers how financial aid works. Bring your family into it. That's why the Senior Division holds financial aid workshops for families. These forms are easier when you do them together, and nobody should have to figure this out alone.`,
        },
        { kind: "lesson", lesson: "bie-paying-for-college" },
        {
          kind: "segment",
          title: "See it for yourself",
          body: `Brochures and websites only show you so much. Every college looks great in photos. The best way to know whether a place fits is to walk it.

That's why Boyz II Excellence takes Seniors on campus tours every quarter, to schools like UC Riverside, Cal State San Bernardino, and Cal Poly Pomona, plus community colleges and technical schools. You'll meet with admissions staff and student groups and see what campus life is really like.

Whether you're on one of our tours or visiting with your family, go in with a plan. Know what to look for and what to ask. The next lesson gets you ready. See it. Walk it. Picture yourself there.`,
        },
        { kind: "lesson", lesson: "bie-campus-visits" },
        {
          kind: "segment",
          title: "Your next step",
          body: `Look at where you are now. You know the paths after high school, and that each one is real. You know how GPA works and which habits raise it. You know the difference between test-optional and test-required, how an application comes together, what makes an essay memorable, how financial aid works, and what to ask on a campus tour.

Now make it yours. Pick one thing to do this month: meet with your counselor about your classes, take a practice test, start a scholarship list, or sign up for the next campus tour. Tell your mentor what you picked so he can check in on you.

A clear plan from now to your acceptance letter starts with one step. Take the final exam, then go take that step.`,
        },
      ],
      pretest: [
        {
          prompt: "What is it called when a student starts at a community college and then moves to a university to finish a bachelor's degree?",
          options: ["Graduating early", "Early decision", "Transferring", "Dual enrollment"],
          correct_index: 2,
          explanation: "Transferring is a common, lower-cost path to a bachelor's degree.",
        },
        {
          prompt: "What does GPA stand for?",
          options: [
            "Grade point average",
            "General placement assessment",
            "Graduation progress amount",
            "Grade percentage adjustment",
          ],
          correct_index: 0,
          explanation: "GPA, or grade point average, turns all your grades into one number.",
        },
        {
          prompt: "A college says it's test-optional. What does that mean?",
          options: [
            "You must send an SAT or ACT score",
            "You can choose whether to send a test score",
            "The college doesn't accept any applications",
            "You must take a test on campus",
          ],
          correct_index: 1,
          explanation: "Test-optional means sending a score is your choice.",
        },
        {
          prompt: "How much does it cost to file the FAFSA on the official site?",
          options: [
            "$25",
            "It depends on your family's income",
            "$100",
            "Nothing. It's free",
          ],
          correct_index: 3,
          explanation: "The FAFSA is the Free Application for Federal Student Aid, filed free at StudentAid.gov.",
        },
        {
          prompt: "What's the main difference between a grant and a loan?",
          options: [
            "A grant usually doesn't have to be paid back; a loan does",
            "A loan usually doesn't have to be paid back; a grant does",
            "Grants are only for graduate students",
            "There's no difference",
          ],
          correct_index: 0,
          explanation: "Grants are free money, often based on need. Loans must be repaid with interest.",
        },
      ],
      final: [
        {
          prompt: "You earned an A, an A, a B and a B on the usual 4-point scale. What's your GPA?",
          options: ["3.0", "3.25", "3.75", "3.5"],
          correct_index: 3,
          explanation: "4 + 4 + 3 + 3 = 14 points, divided by 4 classes, is 3.5.",
        },
        {
          prompt: "You want to become an electrician and earn a paycheck while you learn. Which path fits best?",
          options: [
            "An apprenticeship",
            "A four-year liberal arts college",
            "Waiting a few years before deciding",
            "Early decision at a private university",
          ],
          correct_index: 0,
          explanation: "Apprenticeships pay you to learn a skilled trade from experienced workers.",
        },
        {
          prompt: "A college is test-free, sometimes called test-blind. What does that mean?",
          options: [
            "You must send both an SAT and an ACT score",
            "Scores are optional but help a lot",
            "The college doesn't consider SAT or ACT scores for admission, even if you send them",
            "The college gives its own entrance test",
          ],
          correct_index: 2,
          explanation: "Test-free schools don't look at scores for admission decisions.",
        },
        {
          prompt: "What happens if you apply early decision and you're accepted?",
          options: [
            "You can wait until spring to decide",
            "You've agreed to attend that college",
            "You automatically get a full scholarship",
            "You must also apply early decision somewhere else",
          ],
          correct_index: 1,
          explanation: "Early decision is binding, so only use it for a school you're sure about.",
        },
        {
          prompt: "You aren't sure whether your teacher allows AI on a homework assignment. What should you do?",
          options: [
            "Use it and hope nobody notices",
            "Have it write the whole assignment, then change a few words",
            "Assume it's allowed because classmates use it",
            "Ask your teacher before you use it",
          ],
          correct_index: 3,
          explanation: "Rules about AI vary by class. When you aren't sure, ask first.",
        },
        {
          prompt: "A chatbot gives you a quote and a source for your history paper. What should you do before using it?",
          options: [
            "Check the quote and source yourself, because chatbots can make things up",
            "Use it, because chatbots always look facts up",
            "Ask the chatbot if it's sure, then use it",
            "Change a few words so it's your own",
          ],
          correct_index: 0,
          explanation: "Chatbots can state invented facts confidently, so anything you rely on needs a real check.",
        },
        {
          prompt: "A company offers to find you scholarships if you pay a $75 fee. What's the best response?",
          options: [
            "Pay it, since scholarships are worth more",
            "Pay half now and half after you win",
            "Pass. Real scholarships and scholarship searches don't require you to pay",
            "Give them your FAFSA login instead of paying",
          ],
          correct_index: 2,
          explanation: "You should never have to pay to find or apply for scholarships.",
        },
        {
          prompt: "On a campus visit, which question best helps you learn whether students succeed there?",
          options: [
            "What color is the school's logo?",
            "What share of students graduate in four years, and in six?",
            "How many parking spots are there?",
            "When was the oldest building built?",
          ],
          correct_index: 1,
          explanation: "Graduation rates show how well a college helps students finish.",
        },
      ],
    },
  ],

  /* ====================================================================== */
  /* Sample sponsor                                                         */
  /* ====================================================================== */
  sponsors: [
    {
      key: "sample-credit-union",
      name: "Inland Neighbors Credit Union (sample)",
      primary_color: "#1F5E4A",
      accent_color: "#F2B134",
      font: "rounded",
      message:
        "Good money habits are easier to build at 15 than to fix at 35. We support Money Moves because every young man should know how to open an account, set a savings goal and use credit wisely before he ever needs to.",
    },
  ],

  offersSignature: [
    {
      slug: "tech-ready-youth",
      delivery: "instructor_led",
      schedule_note: "With your mentor group",
      show_leaderboard: true,
    },
  ],
};
