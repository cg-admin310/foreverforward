// Eve's Garden of Wellness: starter content for a partner org on the Learning
// Network. Community sound healing and breathwork in South LA.
//
// Org facts come only from the org's own site (eve.4everforward.net). Voice:
// warm, unhurried, "come as you are", no pressure. No medical or therapeutic
// claims: sound and breath support wellbeing; they never cure, treat or heal.
// Every course carries the org's disclaimer and the 988 / 911 crisis line.

import type { SeedQuestion } from "../lessons";
import type { PartnerLesson, PartnerOrg } from "./types";

const DISCLAIMER = `"Sound healing supports wellbeing. It is not a substitute for medical or mental health care."`;
const CRISIS = `If you're in crisis or thinking about hurting yourself, call or text 988 (in the US) or call 911 in an emergency.`;

/* ------------------------------------------------------------------------ */
/* Lessons                                                                   */
/* ------------------------------------------------------------------------ */

const LESSONS: PartnerLesson[] = [
  /* ---------------------------------------------------------------------- */
  {
    key: "eve-stress-in-your-body",
    title: "What stress does in your body",
    topic: "wellness",
    summary: "A plain-words picture of your nervous system as a gas pedal and a brake, and why your breath is a good place to start.",
    est_minutes: 7,
    body: `## Stress lives in the body, too

Most of us talk about stress like it lives only in our heads. "I've got a lot on my mind." But a lot of the time, stress shows up in the body first. Tight shoulders. A clenched jaw. A stomach that won't settle. Sleep that comes late or not at all.

That isn't weakness, and it isn't you doing something wrong. It's your body doing a job it was built to do.

## A gas pedal and a brake

Here is one simple way to picture it. Your **nervous system**, the network of nerves that runs from your brain through your whole body, works something like a gas pedal and a brake.

- The **gas pedal** gets you ready to act. When something feels like a threat, your heart beats faster, your breathing gets quick and shallow, and your muscles tighten. People often call this **fight or flight**.
- The **brake** helps you settle. Your heartbeat slows, your breathing gets slower and deeper, and your body can turn back to everyday work like resting and digesting food.

This is a simple picture. The real system is more complicated, and scientists are still learning about it. But many people find it a useful way to make sense of what they feel.

## When the gas pedal gets stuck

The gas pedal is useful. It helps you jump out of the way of a car or push through a hard day. The trouble comes when it stays pressed down for a long time.

Stress, grief, exhaustion, and everyday responsibilities pile up. Bills. Caring for kids or parents. Losing someone you love. Long shifts. Feeling unsafe, or unseen at school or work. When the pressure doesn't let up, your body can stay on alert even when nothing in the room is wrong.

Some things people notice when they've been running on the gas pedal for a while:

- Feeling on edge or jumpy
- Trouble falling asleep or staying asleep
- Headaches, tight muscles, or a tense stomach
- Snapping at people you love
- Feeling tired and wired at the same time

These signs can have many causes, and this course can't tell you what's behind yours. If something keeps bothering you or worries you, a doctor or counselor is the right person to talk with.

## You can practice finding the brake

Here is the hopeful part. You can't always change what's pressing on you, but you can practice finding the brake.

Your breath is one of the few parts of this system you can steer on purpose. You can't tell your heart to slow down, but you can choose to breathe more slowly. Many people find that slow breathing, especially a long, easy breath out, helps them feel calmer. Quiet, sound, stillness, rest, and time with people who feel safe can help too.

None of this is about never feeling stress again. Stress is part of being alive. The goal is to give your body more chances to come back down after it goes up.

## Stress that gets handed down

Many families carry stress for a long time, passed down in habits like "don't talk about it" or "just keep going." Those habits often helped people get through very hard times. You can honor that and still choose something gentler for yourself. Breaking a cycle can start with something as small as one slow breath.

## Remember this

- Stress shows up in the body: tight muscles, quick breathing, poor sleep.
- One way to picture your nervous system: a **gas pedal** that gets you ready to act and a **brake** that helps you settle.
- The gas pedal is useful, but it can get stuck when stress doesn't let up.
- Your breath is one part of the system you can steer on purpose.
- This lesson is not a diagnosis. Talk with a doctor or counselor about anything that worries you.`,
    key_points: [
      "Stress often shows up in the body first: tight muscles, quick shallow breathing, a tense stomach, poor sleep.",
      "One simple picture of the nervous system is a gas pedal that gets you ready to act and a brake that helps you settle.",
      "The gas pedal is useful in the moment, but it can get stuck when stress, grief, or exhaustion don't let up.",
      "Your breath is one of the few parts of this system you can steer on purpose, and many people find a slow breath out calming.",
      "Habits like \"just keep going\" may have helped families survive; you can honor them and still choose something gentler.",
      "This lesson can't explain your symptoms; a doctor or counselor is the right person to talk with about anything that worries you.",
    ],
    questions: [
      {
        prompt: "In the gas pedal and brake picture, what does the gas pedal do?",
        options: [
          "Helps your body rest and digest food",
          "Gets your body ready to act, with a faster heartbeat and quicker breathing",
          "Helps you fall asleep",
          "Turns your feelings off",
        ],
        correct_index: 1,
        explanation: "The gas pedal is the get-ready-to-act side, often called fight or flight. The brake is the side that helps you settle.",
      },
      {
        prompt: "Which part of this system can you most easily change on purpose?",
        options: ["Your heartbeat", "Your digestion", "Your breathing", "How fast your nerves send signals"],
        correct_index: 2,
        explanation: "You can't tell your heart to slow down, but you can choose to breathe more slowly.",
      },
      {
        prompt: "You've had trouble sleeping for weeks and it's starting to worry you. What does this lesson suggest?",
        options: [
          "Talk with a doctor or counselor about it",
          "Ignore it until it goes away",
          "Use this lesson to figure out the cause",
          "Push through and keep going",
        ],
        correct_index: 0,
        explanation: "Many things can cause trouble sleeping. This lesson isn't a diagnosis, so a doctor or counselor is the right person to ask.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "eve-reflect",
    title: "Reflect: noticing what you carry",
    topic: "wellness",
    summary: "How to slow down long enough to hear yourself, with a two-minute body check-in and honest questions you never have to answer out loud.",
    est_minutes: 7,
    body: `## Reflect comes first

Every gathering in the garden begins with Reflect: notice what you are carrying, and slow down long enough to hear yourself.

That sounds simple. It can be harder than it sounds. Many of us are so busy taking care of everything and everyone that we don't notice how we're doing until something gives.

Noticing is a skill. It gets easier with practice, and you can start today.

## Why noticing helps

You can't set something down if you don't know you're holding it. When you notice "my shoulders are up by my ears" or "I've been holding my breath," you get a choice you didn't have a second ago. You can drop your shoulders. You can let a breath out.

Noticing isn't judging. The point isn't "I shouldn't feel this way." The point is "this is how I feel right now." Both things are true: your feelings are real, and feelings change.

## A body check-in, step by step

A body check-in takes about two minutes. You can do it sitting, lying down, on the bus, or in a parked car.

1. Get as comfortable as you can. Close your eyes if that feels okay, or rest your eyes on one spot on the floor.
2. Breathe normally. Don't try to change your breath yet. Just notice it. Is it fast or slow? High in your chest or low in your belly?
3. Starting at the top of your head, move your attention down slowly: forehead, jaw, neck, shoulders, chest, stomach, back, hips, legs, feet.
4. At each spot, ask yourself: is this tight, loose, warm, heavy, achy, or nothing much? There's no right answer.
5. If you find tension, see if it softens a little as you breathe out. If it doesn't, that's fine. You noticed it, and that counts.
6. Finish by feeling your feet on the floor, or your back against the chair or mat.

If paying attention to your body ever feels upsetting, open your eyes, look around the room, and name a few things you can see. You are always in charge of how far you go.

## Honest questions

Gatherings in the garden include honest questions you never have to answer out loud. You can use questions like these at home too. Pick one and let it sit with you:

- What am I carrying today that isn't mine to carry?
- What do I need right now: rest, food, company, quiet, or something else?
- When did I last feel at ease? Where was I, and who was with me?
- What would I say to a friend who felt the way I feel?

You don't have to find answers. Sometimes asking the question is the work. Some people like to write their thoughts in a notebook or a notes app. Others just sit with them.

## Small moments count

You don't need a quiet house or a free hour. Reflect can fit into moments you already have:

- Before you start the car or step off the bus
- While the water heats up for tea or a shower
- Right before you open your phone in the morning
- Lying in bed before sleep

One minute of honest noticing, done often, can teach you a lot about yourself.

## Remember this

- Reflect means noticing what you're carrying and slowing down long enough to hear yourself.
- Noticing gives you a choice, like dropping your shoulders or letting a breath out.
- Noticing isn't judging. "This is how I feel right now" is enough.
- A **body check-in** moves your attention slowly from head to feet, asking how each part feels.
- If it feels upsetting, open your eyes and name what you see. You decide how far to go.`,
    key_points: [
      "Reflect is the first part of every gathering: notice what you are carrying and slow down long enough to hear yourself.",
      "You can't set something down until you notice you're holding it; noticing gives you a choice.",
      "Noticing is not judging: the goal is \"this is how I feel right now,\" not \"I shouldn't feel this way.\"",
      "A body check-in takes about two minutes and moves your attention slowly from the top of your head to your feet.",
      "If a check-in feels upsetting, open your eyes, look around, and name a few things you see; you are in charge of how far you go.",
      "Honest questions don't need answers, and one minute of noticing fits into moments you already have.",
    ],
    questions: [
      {
        prompt: "What is the main goal of a body check-in?",
        options: [
          "To fix every tight muscle",
          "To notice how your body feels right now, without judging it",
          "To make your breathing as fast as possible",
          "To decide what's wrong with you",
        ],
        correct_index: 1,
        explanation: "A check-in is about noticing. You don't have to fix or judge anything you find.",
      },
      {
        prompt: "During a check-in you notice your jaw is tight, and it doesn't loosen when you breathe out. What does the lesson say?",
        options: [
          "You did it wrong and should start over",
          "Clench harder so it relaxes later",
          "That's fine. You noticed it, and that counts",
          "Stop doing check-ins",
        ],
        correct_index: 2,
        explanation: "Tension doesn't have to go away. Noticing it is the practice.",
      },
      {
        prompt: "Paying attention to your body starts to feel upsetting. What can you do?",
        options: [
          "Open your eyes, look around, and name a few things you can see",
          "Keep your eyes closed and push through",
          "Hold your breath until it passes",
          "Start the check-in again from the top",
        ],
        correct_index: 0,
        explanation: "Looking around and naming what you see brings your attention back to the room. You are always in charge of how far you go.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "eve-release",
    title: "Release: three ways to breathe",
    topic: "wellness",
    summary: "Step-by-step even breath, 4-7-8, and double sigh, when to use each one, and how to practice safely.",
    est_minutes: 8,
    body: `## Letting the breath help

The second part of every gathering is Release. In the garden, crystal singing bowls and long, slow breaths give your nervous system permission to put down what no longer serves you. The breathing part can come home with you.

Here are three practices. Each one fits a different kind of moment.

## Before you start

- Breathe gently. Nothing here should strain or hurt. There is nothing to force.
- If you feel dizzy, lightheaded, or short of breath, stop and breathe normally. Sit or lie down until you feel steady.
- If holding your breath feels uncomfortable, skip the hold. Just breathe in and out slowly.
- If you have asthma or another breathing condition, a heart condition, or you're pregnant, check with your doctor before trying breathing practices with holds or long counts.
- Practice somewhere you can sit or lie down safely, not while driving.

## Even breath

**When to use it:** when your mind is busy and you need to come back to your body.

1. Sit or lie down comfortably. Let your shoulders drop.
2. Breathe in slowly through your nose for a count of 4.
3. Breathe out slowly for a count of 4.
4. Keep going for a minute or two, breathing in and out for the same count.

If 4 feels too long, try 3 in and 3 out. If it feels easy, try 5 and 5. The exact number matters less than keeping the breath even and gentle.

## 4-7-8 breath

**When to use it:** when you're wound up and need to let something go.

1. Sit with your back supported, or lie down.
2. Breathe out fully through your mouth.
3. Close your mouth and breathe in quietly through your nose for a count of 4.
4. Hold your breath for a count of 7.
5. Breathe out through your mouth for a count of 8. Some people like to make a soft whoosh sound.
6. That's one round. Do three or four rounds, then go back to breathing normally.

Count at whatever speed feels comfortable. The out-breath should be about twice as long as the in-breath. If the hold feels uncomfortable, make it shorter or skip it. Some people feel a little lightheaded the first few times. If that happens, stop and breathe normally.

## Double sigh

**When to use it:** when you need a quick reset in under a minute.

1. Breathe in through your nose until your lungs feel comfortably full.
2. Without breathing out, take a second, shorter breath in through your nose to top it up.
3. Let it all go slowly through your mouth in one long breath out, longer than the breaths in.
4. Repeat one to three times, then breathe normally.

Many people notice they do something like this on their own, after a good cry or a long day. Your body may already know this one.

## Choosing a practice

- Your mind is racing in class, at work, or in a waiting room: try **even breath**. Nobody around you needs to know.
- You're lying awake, wound up from the day: try **4-7-8**.
- You have thirty seconds before you walk into something hard: try the **double sigh**.

It's normal for one practice to feel better to you than the others. Use what works. And if none of them feel good today, that's okay too. Breathing normally and noticing it is enough.

## Remember this

- **Even breath:** in and out for the same count, like 4 and 4. For a busy mind.
- **4-7-8:** in through the nose for 4, hold for 7, out through the mouth for 8, for a few rounds. For when you're wound up.
- **Double sigh:** two breaths in through the nose, the second a top-up, then a long breath out through the mouth. For a quick reset.
- Stop and breathe normally if you feel dizzy. Skip any hold that feels uncomfortable.
- Check with your doctor first if you have a breathing or heart condition.`,
    key_points: [
      "Even breath means breathing in and out for the same count, such as 4 and 4; many people use it when their mind is busy.",
      "4-7-8 means in through the nose for 4, hold for 7, and out through the mouth for 8, for three or four rounds; it's for when you're wound up.",
      "The double sigh is two breaths in through the nose, the second a short top-up, then one long breath out through the mouth; it takes under a minute.",
      "Nothing should be forced: if you feel dizzy or lightheaded, stop and breathe normally.",
      "If a hold feels uncomfortable, shorten it or skip it and just breathe slowly.",
      "Check with your doctor before practicing holds or long counts if you have a breathing or heart condition or are pregnant.",
    ],
    questions: [
      {
        prompt: "In 4-7-8 breathing, what do the three numbers stand for?",
        options: [
          "Breathe in for 4, breathe out for 7, rest for 8",
          "Hold for 4, breathe in for 7, breathe out for 8",
          "Breathe in for 4, hold for 7, breathe out for 8",
          "Four rounds, seven minutes, eight times a day",
        ],
        correct_index: 2,
        explanation: "You breathe in through your nose for 4, hold for 7, and breathe out through your mouth for 8.",
      },
      {
        prompt: "You start to feel dizzy during a breathing practice. What should you do?",
        options: [
          "Hold your breath longer",
          "Stop and breathe normally until you feel steady",
          "Breathe faster to catch up",
          "Finish all your rounds first",
        ],
        correct_index: 1,
        explanation: "Nothing here should be forced. Stop, breathe normally, and sit or lie down until you feel steady.",
      },
      {
        prompt: "You have thirty seconds before a hard conversation. Which practice is built for a quick reset like this?",
        options: ["Double sigh", "4-7-8", "A two-minute body check-in", "Ten rounds of even breath"],
        correct_index: 0,
        explanation: "The double sigh takes under a minute: two breaths in through the nose, then one long breath out.",
      },
      {
        prompt: "What makes even breath \"even\"?",
        options: [
          "You hold your breath as long as you breathe in",
          "You only breathe through your mouth",
          "You breathe as deeply as you possibly can",
          "You breathe in and out for the same count",
        ],
        correct_index: 3,
        explanation: "Even breath keeps the in-breath and out-breath the same length, for example 4 and 4.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "eve-reset",
    title: "Reset: making it a practice",
    topic: "wellness",
    summary: "How to build a small daily practice that lasts, and why rest and connection belong in it.",
    est_minutes: 7,
    body: `## Healing is a practice

The third part of every gathering is Reset: walk back into your week lighter, regulated, reconnected, and a little more like yourself.

"Regulated" is a word you'll hear a lot in wellness spaces. In plain words, it means your body has come down off the gas pedal enough that you can think clearly, feel what you feel, and respond instead of react.

One good evening doesn't undo a hard year. That's why Eve's Garden says healing is a practice. It's something you come back to again and again, the way you keep watering a garden.

## Start smaller than you think

A common mistake with any new habit is starting too big. A plan for thirty minutes a day sounds great, and then life happens. Start with something so small it feels almost too easy:

- One double sigh after you park the car
- One body check-in before you get out of bed
- One minute of even breath before you open your phone
- Three rounds of 4-7-8 when you lie down at night

Small and steady usually lasts longer than big and occasional.

## Tie it to something you already do

You already have routines: brushing your teeth, making coffee, waiting for the bus, dropping the kids off. Tie your new practice to one of them with a simple sentence:

"After I ___, I will ___."

- After I turn off the car, I will take one double sigh.
- After I brush my teeth at night, I will do three rounds of 4-7-8.
- After I sit down at my desk, I will check in with my shoulders.

If you miss a day, start again the next day. Missing a day doesn't erase anything you've done.

## Rest is part of the practice

Many of us were taught that rest is something you earn once everything is done. But everything is never done. Rest isn't laziness. It's part of how your body recovers.

Rest can look like:

- Going to bed a little earlier
- Sitting somewhere quiet for ten minutes without your phone
- A slow walk outside, even around the block
- Listening to music or sound that settles you
- Saying no to one thing this week

## Connection is part of it too

We aren't meant to carry everything alone. That's a big part of why Eve's Garden gathers in community. Many people find that being around people who feel safe helps them settle in a way that's hard to find alone.

Connection can be small:

- A phone call with someone who makes you laugh
- A meal with family, phones down
- Sitting with a friend without needing to talk
- Joining a group or a gathering

If you're a teen, a trusted adult, like a family member, coach, teacher, or school counselor, can be part of your support.

## When to reach for more support

Breathing, rest, and community support your wellbeing. They are not a substitute for medical or mental health care. If stress, sadness, or worry has been getting in the way of your sleep, work, school, or relationships for weeks, talk with a doctor, counselor, or therapist. Reaching out is a strong thing to do.

${CRISIS}

## Remember this

- Reset means walking back into your week lighter. Healing is a practice you return to.
- **Regulated** means calm enough to think clearly and respond instead of react.
- Start very small, and tie the new habit to something you already do.
- If you miss a day, start again. Nothing is erased.
- Rest and connection are part of the practice, not extras.
- Wellness practices don't replace medical or mental health care.`,
    key_points: [
      "Reset is the third part of every gathering: walk back into your week lighter, because healing is a practice you return to.",
      "Being regulated means your body has calmed enough that you can think clearly and respond instead of react.",
      "Start with a practice so small it feels almost too easy, like one double sigh after you park the car.",
      "Tie the new practice to a routine you already have with \"After I ___, I will ___,\" and if you miss a day, simply start again.",
      "Rest and connection with people who feel safe are part of the practice, not rewards you have to earn.",
      "Breathing, rest, and community support wellbeing but don't replace medical or mental health care; in a crisis, call or text 988 in the US, or 911 in an emergency.",
    ],
    questions: [
      {
        prompt: "What's the best way to start a new daily practice, according to this lesson?",
        options: [
          "Commit to an hour every day from the start",
          "Wait until life is less busy",
          "Start very small and tie it to something you already do",
          "Only practice when you feel stressed",
        ],
        correct_index: 2,
        explanation: "Small and steady usually lasts longer, and tying it to an existing routine helps you remember.",
      },
      {
        prompt: "You skipped your practice for three days. What does the lesson suggest?",
        options: [
          "Start again the next day. Missing days doesn't erase anything",
          "Give up, since the habit is broken",
          "Make up for it by practicing three times as long",
          "Start over from the first lesson",
        ],
        correct_index: 0,
        explanation: "Healing is a practice you come back to. You can always start again.",
      },
      {
        prompt: "In plain words, what does it mean to feel \"regulated\"?",
        options: [
          "You never feel stressed again",
          "You're calm enough to think clearly and respond instead of react",
          "You follow a strict schedule",
          "You've stopped having feelings",
        ],
        correct_index: 1,
        explanation: "Being regulated doesn't mean no stress. It means your body has come down enough to think and respond.",
      },
      {
        prompt: "For several weeks, worry has been keeping you up at night and making it hard to focus at work. What's a good next step?",
        options: [
          "Only do more breathing practices",
          "Keep it to yourself",
          "Wait for it to pass on its own",
          "Talk with a doctor, counselor, or therapist",
        ],
        correct_index: 3,
        explanation: "Wellness practices support you, but they're not a substitute for care. When stress gets in the way for weeks, it's time to reach out.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "eve-attention",
    title: "Taking your attention back",
    topic: "wellness",
    summary: "How to quiet notifications, protect the hour before sleep, and choose what you feed your mind.",
    est_minutes: 7,
    body: `## Your attention is worth protecting

Most social media apps are free to use. They make money by showing ads, and ads only pay when people are watching. So the feed has one main job: keep you looking.

As you saw in the last lesson, the feed is a kind of AI. Every pause, like, share, and replay is an example it learns from. Over time it gets very good at finding what holds your attention. But what holds your attention isn't always what's good for you. Posts that make people angry, scared, or worried often hold attention well, so a feed can end up serving more of them.

You can't control how the app is built. You can control a lot about how you use it.

## Notice how the feed leaves you

Start with Reflect. The next time you put your phone down after scrolling, do a quick check-in:

- Where are your shoulders?
- Is your breath fast or slow?
- Do you feel better, worse, or about the same as before you picked it up?

No judging. Just notice. Many people find that some apps or accounts leave them calmer, and others leave them tense. That's useful to know.

## Notifications: who gets to interrupt you

Every buzz and banner pulls your attention away from where you are. Many people find that a phone that buzzes all day keeps them a little on edge. You get to decide who can interrupt you.

1. Open your phone's settings and find **Notifications**.
2. Turn off notifications for apps that aren't real people, like games, shopping, and most social media.
3. Keep them on for calls and messages from people you care about.
4. Try **Do Not Disturb** or a **Focus** mode for meals, family time, and sleep. Most phones let certain people still reach you.
5. Turn off the little red number badges if they pull at you.

## Screens before sleep

Bright screens and exciting or upsetting content late at night can make it harder for many people to wind down and fall asleep. A few ideas:

- Put the phone away 30 minutes before bed. If that feels like too much, start with 10.
- Charge it across the room, not on your pillow or next to your head.
- Turn the brightness down and use night mode in the evening.
- If you wake up in the night, try even breath or a few rounds of 4-7-8 before you reach for the phone.

## Choosing what you feed your mind

In a garden, what you water is what grows. Your mind works a little like that too. And because the feed learns from what you do, you can change what it shows you:

- Follow accounts that teach you something, make you laugh, or leave you feeling steady.
- Mute or unfollow accounts that leave you tense, even if you like the person.
- Use **Not interested** or **See fewer posts like this** when they're offered.
- Search for what you actually want, instead of letting the feed choose for you.

It won't change overnight. A feed learns slowly, the same way it learned the first time.

Not all screen time is the same, either. A video call with your grandmother, music that settles you, or a lesson like this one is different from an hour of scrolling you didn't plan.

## Try a one-week experiment

Pick one change: notifications off for one app, the phone across the room at night, or ten minutes without your phone each morning. Try it for a week. Then check in with yourself. How did you sleep? How did you feel? Keep what helps.

## Remember this

- The feed learns from what you do, and it learns what holds you, not what's good for you.
- Check in with your body after scrolling to see how different apps leave you.
- Turn off notifications from apps that aren't people.
- Give yourself screen-free time before sleep, and charge your phone across the room.
- Follow, mute, and search on purpose. The feed learns from those choices too.`,
    key_points: [
      "Free apps make money from ads, so the feed is built to keep you looking.",
      "The feed is a kind of AI: your pauses, likes, shares, and replays are examples it learns from, and it learns what holds you, not what's good for you.",
      "A quick body check-in after scrolling shows you which apps and accounts leave you calmer and which leave you tense.",
      "Turn off notifications for apps that aren't real people, and use Do Not Disturb or a Focus mode for meals, family time, and sleep.",
      "Screen-free time before bed and charging your phone across the room can help many people wind down.",
      "Because the feed learns from your actions, following, muting, and searching on purpose slowly changes what it shows you.",
    ],
    questions: [
      {
        prompt: "Why does your feed keep showing you more videos like the ones you paused on?",
        options: [
          "A person at the company picks videos for you each day",
          "It learns from what you do, so your pauses and likes act as examples",
          "Your phone is running out of storage",
          "It shows everyone the same videos",
        ],
        correct_index: 1,
        explanation: "The feed is a kind of AI that learns from examples, and your own actions are the examples.",
      },
      {
        prompt: "Which change takes your attention back from notifications?",
        options: [
          "Turn on notifications for every app so you don't miss anything",
          "Check your phone every five minutes instead",
          "Turn off notifications for apps that aren't people, and keep calls and messages from people you care about",
          "Delete your contacts",
        ],
        correct_index: 2,
        explanation: "You decide who gets to interrupt you. Apps that aren't people usually don't need to.",
      },
      {
        prompt: "You wake up at 2 a.m. and can't fall back asleep. What does the lesson suggest trying first?",
        options: [
          "A breathing practice like even breath or 4-7-8",
          "Scrolling until you feel tired",
          "Turning the screen brightness all the way up",
          "Checking your email",
        ],
        correct_index: 0,
        explanation: "A few minutes of slow breathing is a gentler place to start than reaching for the phone.",
      },
      {
        prompt: "How can you slowly change what your feed shows you?",
        options: [
          "You can't. The feed decides everything",
          "Only by buying a new phone",
          "Only by changing your password",
          "Follow, mute, and search on purpose, since the feed learns from your actions",
        ],
        correct_index: 3,
        explanation: "The feed keeps learning from what you do, so new choices slowly teach it something new.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "eve-sound-session-basics",
    title: "What happens at a sound session",
    topic: "wellness",
    summary: "What a sound session is, how an evening in the garden flows, and the four steps of your first visit.",
    est_minutes: 6,
    body: `## What a sound session is

A sound session is about an hour of rest, listening, and gentle guided reflection. At Eve's Garden, the sound comes from **crystal singing bowls**. These are bowls, usually made from quartz crystal, that ring with a long, steady tone when they're played. The sound can fill the room and then fade slowly.

You don't do anything special during a session. You lie down or sit, and you listen. A guide may invite you to notice your breath or ask a quiet question. **You never have to speak.** Any question is just for you.

## How the evening flows

Every gathering moves through three parts, carried by the bowls:

- **Reflect:** notice what you are carrying. Slow down long enough to hear yourself, with guided stillness, body check-ins, and honest questions you never have to answer out loud.
- **Release:** let the sound do the heavy lifting. The bowls and long, slow breaths give your nervous system permission to put down what no longer serves you.
- **Reset:** walk back into your week lighter, and a little more like yourself.

## What sound can and can't do

People experience a session in many different ways. Many people find it deeply relaxing. Some feel sleepy, some feel lighter, and some feel emotion come up, like tears or memories. Some people mostly notice their busy mind. All of that is okay, and none of it means you did it wrong.

As Eve's Garden puts it, sound healing supports wellbeing. It is not a substitute for medical or mental health care. A session is a place to rest and reconnect, not a treatment for any condition.

## Your first time: what you need

You don't need any experience. You don't need special clothes. You don't need to explain yourself. Come as you are. If you have a yoga mat, bring it.

## The four steps

**1. Arrive.** Come a few minutes early. Someone will welcome you at the door. Those few minutes give you time to find a spot and catch your breath before things begin.

**2. Settle in.** Lie down on a mat or sit in a chair, whichever is more comfortable for your body. Take your shoes off if you like. There is no right way to do this. If you need to shift, stretch, or change positions during the session, go ahead.

**3. Listen.** For about an hour, the crystal bowls play and a guide leads gentle reflection. Let the sound wash over you. If your mind wanders, that's normal. You can come back to the sound or your breath whenever you notice.

**4. Stay a while.** Afterward there's water, refreshments, and good company. Stay and talk if you'd like. If you'd rather keep to yourself, you're welcome to slip out quietly.

## Remember this

- A sound session is about an hour of crystal singing bowls and gentle guided reflection.
- You never have to speak. Questions are just for you.
- Every gathering moves through Reflect, Release, and Reset.
- No experience or special clothes needed. Bring a mat if you have one.
- The four steps: arrive, settle in, listen, stay a while.
- Sound healing supports wellbeing. It is not a substitute for medical or mental health care.`,
    key_points: [
      "A sound session is about an hour of crystal singing bowls and gentle guided reflection, and you never have to speak.",
      "Every gathering moves through Reflect, Release, and Reset, carried by the bowls.",
      "People feel many different things during a session, from relaxed to sleepy to emotional, and all of it is okay.",
      "Sound healing supports wellbeing; it is not a substitute for medical or mental health care.",
      "You don't need experience, special clothes, or to explain yourself; bring a mat if you have one.",
      "The four steps of a first visit are arrive, settle in, listen, and stay a while (or slip out quietly).",
    ],
    questions: [
      {
        prompt: "During a sound session, do you have to answer the guide's questions out loud?",
        options: [
          "Yes, everyone takes a turn",
          "Only on your first visit",
          "No. You never have to speak",
          "Only if the guide calls on you",
        ],
        correct_index: 2,
        explanation: "The questions are just for you. You never have to speak at a session.",
      },
      {
        prompt: "What do you need to bring to your first session?",
        options: [
          "Nothing special. Come as you are, and bring a mat if you have one",
          "Yoga clothes and your own singing bowl",
          "A note from your doctor",
          "Years of meditation experience",
        ],
        correct_index: 0,
        explanation: "No experience, special clothes, or explanations are needed. A mat is welcome if you have one.",
      },
      {
        prompt: "Which statement about sound sessions is accurate?",
        options: [
          "They cure stress and anxiety",
          "They support wellbeing but are not a substitute for medical or mental health care",
          "They replace the need to see a counselor",
          "They only work if you feel something strong",
        ],
        correct_index: 1,
        explanation: "Sound healing supports wellbeing. It is not a treatment and doesn't replace medical or mental health care.",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  {
    key: "eve-sound-session-comfort",
    title: "Making the session work for you",
    topic: "wellness",
    summary: "How to ask for accommodations, what to do if feelings come up, and how to take care of yourself after the session.",
    est_minutes: 6,
    body: `## Everyone belongs in the garden

Eve's Garden is for anyone carrying too much. That includes people who use a wheelchair or cane, people who can't lie on the floor, people who are sensitive to sound or light, and people who are more comfortable in a language other than English. You belong here, and the space can be shaped around you.

## Asking for accommodations

The easiest way to get what you need is to tell the team ahead of time. You can email info@evesgardenofwellness.org or send a message on Instagram at @evesgardenofwellness. Things you can ask about include:

- **A chair** instead of lying on a mat
- **A quieter spot** in the room, a little farther from the bowls
- **Seating** that works for your body
- **Mobility** needs, like getting in and around the space
- **Sensory sensitivities**, such as to sound, light, or scent
- **Language preference**, if another language would help you feel at home

You don't have to explain why. A short note like "I'll need a chair near the door" is enough.

## Taking care of yourself during the session

You're in charge of your own experience the whole time.

- Change positions whenever you need to. Sitting up, lying down, or stretching are all fine.
- Keep your eyes open if closing them doesn't feel safe or comfortable.
- If the sound feels like too much, it's okay to step out for a moment.
- If you're asked to notice your breath, breathe at your own pace. Nothing should be forced.

## If feelings come up

Quiet and sound can make room for feelings that have been waiting. Some people cry. Some people feel grief, or memories surface. That's a common, human response, and you're not doing anything wrong.

If a feeling starts to feel too big, try opening your eyes and naming a few things you can see in the room. Feel your feet or your back against the floor. You can also step out, get some water, or talk with someone on the team after the session.

A session is a supportive space, but it isn't therapy. If feelings that come up stay heavy in the days after, consider talking with a counselor or therapist.

${CRISIS}

## After the session

The end of the hour is the start of Reset: walking back into your week lighter.

- **Take your time getting up.** Roll to one side and sit for a moment before you stand.
- **Drink some water.** It's there for you, along with refreshments.
- **Give yourself a few minutes** before driving if you feel very relaxed or sleepy.
- **Notice how you feel**, tonight and tomorrow. There's no right answer.
- **Bring a little home.** Try one of the breathing practices before bed, or a short body check-in the next morning.

Healing is a practice. Many people find that coming back again and again matters more than any one evening.

## Remember this

- Tell the team ahead of time about anything you need: a chair, a quieter spot, seating, mobility, sensory needs, or language.
- You can change positions, keep your eyes open, or step out whenever you need to.
- Tears and strong feelings are a common response. Name what you see, feel your feet, and reach out if they stay heavy.
- A session isn't therapy. It supports wellbeing alongside other care.
- Afterward, get up slowly, drink water, and give yourself time before driving.`,
    key_points: [
      "Eve's Garden is for anyone carrying too much, and the space can be shaped around your needs.",
      "Tell the team ahead of time about accommodations: a chair, a quieter spot, seating, mobility, sensory sensitivities, or language preference.",
      "You're in charge during the session: change positions, keep your eyes open, or step out whenever you need to.",
      "Tears or strong feelings are a common response; open your eyes, name what you see, and reach out to someone if they stay heavy.",
      "A session supports wellbeing but isn't therapy; in a crisis, call or text 988 in the US, or 911 in an emergency.",
      "Afterward, get up slowly, drink water, give yourself time before driving, and carry a small practice home.",
    ],
    questions: [
      {
        prompt: "You can't lie on the floor and would like a chair. What's the best thing to do?",
        options: [
          "Stay home, since sessions are only for people who can lie down",
          "Tell the team ahead of time so they can have a chair ready",
          "Stand at the back the whole hour",
          "Explain your medical history at the door",
        ],
        correct_index: 1,
        explanation: "Accommodations like a chair are welcome. Letting the team know ahead of time is the easiest way, and you don't have to explain why.",
      },
      {
        prompt: "Partway through a session, you start to cry. What does the lesson say?",
        options: [
          "It's a common, human response and you're not doing anything wrong",
          "It means the session isn't working",
          "You should leave and not come back",
          "You need to stop it right away",
        ],
        correct_index: 0,
        explanation: "Quiet and sound can make room for feelings. Tears are common and okay.",
      },
      {
        prompt: "The session ends and you feel very relaxed and a little sleepy. What's a good idea before you drive home?",
        options: [
          "Leave right away so you don't lose the feeling",
          "Do ten rounds of 4-7-8 in the car",
          "Get up slowly, drink some water, and give yourself a few minutes",
          "Skip the water so you don't have to stop on the way",
        ],
        correct_index: 2,
        explanation: "Taking your time, drinking water, and waiting a few minutes helps you get home safely.",
      },
    ],
  },
];

/* ------------------------------------------------------------------------ */
/* Course tests                                                              */
/* ------------------------------------------------------------------------ */

const BREATHE_PRETEST: SeedQuestion[] = [
  {
    prompt: "In the \"gas pedal and brake\" picture of your nervous system, what does the brake do?",
    options: [
      "Gets you ready to run or fight",
      "Makes your heart beat faster",
      "Helps your body settle, with slower breathing and a slower heartbeat",
      "Keeps you on alert all night",
    ],
    correct_index: 2,
    explanation: "The brake is the settling side. The gas pedal is the get-ready-to-act side.",
  },
  {
    prompt: "In 4-7-8 breathing, what do you do during the count of 7?",
    options: ["Breathe in", "Hold your breath", "Breathe out", "Rest and breathe normally"],
    correct_index: 1,
    explanation: "You breathe in for 4, hold for 7, and breathe out for 8.",
  },
  {
    prompt: "Why does a social media feed keep showing you certain kinds of posts?",
    options: [
      "It learns from what you pause on, like, and share",
      "It shows the same posts to everyone",
      "Your friends choose what you see",
      "It picks posts at random",
    ],
    correct_index: 0,
    explanation: "A feed is a kind of AI that learns from your actions, so your own pauses and likes shape it.",
  },
  {
    prompt: "Which of these can be a sign that stress has been building up in your body?",
    options: [
      "Feeling rested and easygoing",
      "Sleeping well every night",
      "Feeling hungry at lunchtime",
      "Tight shoulders, trouble sleeping, and feeling on edge",
    ],
    correct_index: 3,
    explanation: "Stress often shows up in the body as tight muscles, poor sleep, and feeling jumpy or on edge.",
  },
];

const BREATHE_FINAL: SeedQuestion[] = [
  {
    prompt: "Which set of steps describes 4-7-8 breathing?",
    options: [
      "In through the mouth for 8, hold for 7, out through the nose for 4",
      "In through the nose for 4, hold for 7, out through the mouth for 8",
      "In for 4, out for 4, repeated for a minute",
      "Two breaths in, then one long breath out",
    ],
    correct_index: 1,
    explanation: "4-7-8 is in through the nose for 4, hold for 7, and out through the mouth for 8, for a few rounds.",
  },
  {
    prompt: "What is the double sigh?",
    options: [
      "Breathing in and out for the same count",
      "Holding your breath twice as long as usual",
      "Two breaths in through the nose, the second a top-up, then a long breath out through the mouth",
      "Sighing loudly two times in a row",
    ],
    correct_index: 2,
    explanation: "The double sigh is a full breath in, a short top-up breath in, and one long, slow breath out.",
  },
  {
    prompt: "Holding your breath during 4-7-8 feels uncomfortable. What should you do?",
    options: [
      "Shorten the hold or skip it and just breathe slowly",
      "Hold longer until it feels normal",
      "Breathe as fast as you can instead",
      "Do twice as many rounds",
    ],
    correct_index: 0,
    explanation: "Nothing should be forced. Skip or shorten any hold that feels uncomfortable, and stop if you feel dizzy.",
  },
  {
    prompt: "What does a feed's AI learn from?",
    options: [
      "Only the words in your profile",
      "Rules a person wrote about what you like",
      "Nothing. Feeds don't change",
      "Your actions, like what you pause on, like, share, and replay",
    ],
    correct_index: 3,
    explanation: "Your actions are the feed's training examples, which is why changing what you do slowly changes what it shows you.",
  },
  {
    prompt: "You want to build a daily practice that actually lasts. Which plan fits what you learned?",
    options: [
      "Thirty minutes every morning starting tomorrow, no exceptions",
      "One double sigh each time you park the car, starting again whenever you miss a day",
      "Only practice on days when you feel very stressed",
      "Wait until your schedule clears up",
    ],
    correct_index: 1,
    explanation: "Start very small, tie it to something you already do, and start again when you miss a day.",
  },
  {
    prompt: "Which statement about breathing practices and sound healing is accurate?",
    options: [
      "They cure anxiety and replace the need for therapy",
      "They only help if you practice for hours",
      "They support wellbeing but are not a substitute for medical or mental health care",
      "They're only for people who've never felt stressed",
    ],
    correct_index: 2,
    explanation: "They can help you feel calmer, but they don't replace care. In a crisis, call or text 988 in the US, or 911 in an emergency.",
  },
];

/* ------------------------------------------------------------------------ */
/* Org                                                                       */
/* ------------------------------------------------------------------------ */

export const EVES_GARDEN: PartnerOrg = {
  slug: "eves-garden",
  name: "Eve's Garden of Wellness",
  tagline: "Meet me in the garden.",
  about: `Community sound healing and breathwork in South LA for anyone carrying too much. All ages, donation-based, and kids are always free. Come as you are.

Our mission is to cultivate healing, empowerment, and generational wellness within Black and Brown communities by creating safe spaces for mental, emotional, and spiritual growth. Through sound healing, meditation, nervous system restoration, financial literacy, and community-based wellness workshops, we give inner-city youth and adults tools to heal, grow, and thrive. We're committed to breaking cycles of stress and trauma by reconnecting our communities to peace, knowledge, self-care, and collective healing.`,
  primary_color: "#0F2A1D",
  accent_color: "#F58A1F",
  website_url: "https://eve.4everforward.net",
  audience_note: "Teens and adults, 13 and up.",
  lessons: LESSONS,
  sponsors: [
    {
      key: "sample-market",
      name: "Crenshaw Corner Market (sample)",
      primary_color: "#3E6B48",
      accent_color: "#F2C14E",
      font: "serif",
      message:
        "We keep fresh fruit, tea, and cold water on the shelves for the neighbors who walk through our door every day. We support this course because calm, rest, and wellness belong in our neighborhood too.",
    },
  ],
  courses: [
    /* -------------------------------------------------------------------- */
    {
      slug: "breathe",
      title: "Breathe: A Beginner's Practice",
      summary:
        "A gentle start to breathwork, built on Reflect, Release, and Reset. Learn what stress does in your body, three breathing practices you can use anywhere, and how to take your attention back from your phone.",
      audience: "Teens and adults, 13 and up.",
      est_minutes: 60,
      pass_threshold: 70,
      items: [
        {
          kind: "segment",
          title: "Come as you are",
          body: `Welcome to the garden. You don't need any experience to be here, and you don't need to explain yourself. Come as you are.

Stress, grief, exhaustion, and everyday responsibilities pile up in your nervous system. This course is a gentle place to start setting some of that down. We'll follow the same path as our gatherings: Reflect, Release, Reset. Along the way, you'll learn three breathing practices you can use anywhere.

Move at your own pace. Skip anything that doesn't feel right today.

A note we share at every gathering: ${DISCLAIMER} The same goes for breathing practices.

${CRISIS}`,
        },
        { kind: "lesson", lesson: "eve-stress-in-your-body" },
        {
          kind: "segment",
          title: "Slow down long enough to hear yourself",
          body: `Before we change anything, we notice. That's how every gathering in the garden begins.

Most of us move so fast that we only find out how tired we are when we finally stop. In this next lesson you'll try a short body check-in and sit with a few honest questions. You never have to answer them out loud, and you never have to share what you find.

Get comfortable. Loosen your shoulders if you can. There's nowhere you need to be for the next few minutes.`,
        },
        { kind: "lesson", lesson: "eve-reflect" },
        {
          kind: "segment",
          title: "Put it down for a while",
          body: `In the garden, this is the part where the crystal bowls start to ring and the room gets quiet. We let the sound do the heavy lifting.

At home, your breath can do some of that work. Next you'll learn the three practices we teach: even breath, 4-7-8, and the double sigh. Try each one slowly. If one doesn't feel right, let it go and try another. If you feel dizzy at any point, stop and breathe normally.

There's nothing to force here. Just a little more room to breathe.`,
        },
        { kind: "lesson", lesson: "eve-release" },
        {
          kind: "segment",
          title: "Walk back into your week lighter",
          body: `At the end of every gathering, we take a moment before we stand up and head back out into the world. That's Reset.

You can't sit in the garden all week. Life keeps going: work, school, kids, bills, the people who need you. Next, you'll learn how to carry a small piece of this practice into your everyday life, along with two things we can't do without: rest and each other.

Healing is a practice. It starts small.`,
        },
        { kind: "lesson", lesson: "eve-reset" },
        {
          kind: "segment",
          title: "Where does your attention go?",
          body: `Here's something many of us don't think about. The phone in your pocket is learning, too.

Every time you pause on a video, tap like, or watch something twice, your feed takes note. Over time it gets very good at holding your attention, sometimes for hours, sometimes with things that leave you more wound up than before.

Our friends at Forever Forward wrote the next lesson about how AI learns from examples. As you read it, think about your own feed. What examples have you been giving it?`,
        },
        { kind: "lesson", lesson: "how-ai-learns" },
        {
          kind: "segment",
          title: "What your feed has been learning",
          body: `Now you know the secret. Your feed is a model trained on examples, and a lot of those examples come from you: what you watch, what you skip, what keeps you scrolling at midnight.

That can feel unsettling. It's also good news. If the feed learns from what you do, then what you do can teach it something new.

The next lesson is about taking your attention back: quieting notifications, protecting your sleep, and choosing what you feed your mind. Small steps, the same as everything else here.`,
        },
        { kind: "lesson", lesson: "eve-attention" },
        { kind: "sponsor", sponsor: "sample-market" },
        {
          kind: "segment",
          title: "Healing is a practice",
          body: `You made it through. Take one slow breath before you go.

You now have a way to notice what you're carrying, three breathing practices for different moments, a small daily habit to try, and some ways to take your attention back. You don't have to use all of it. Pick one thing and come back to it.

When you're ready, come breathe with us in person on the 1st and 3rd Mondays at Crenshaw Yoga & Dance. Kids under 16 are always free.

${DISCLAIMER}

${CRISIS}`,
        },
      ],
      pretest: BREATHE_PRETEST,
      final: BREATHE_FINAL,
      offering: { delivery: "self_paced" },
    },

    /* -------------------------------------------------------------------- */
    {
      slug: "first-sound-session",
      title: "What to Expect at a Sound Session",
      summary:
        "A short guide for first-timers: what a sound session is, how to settle in, how to ask for what you need, bringing kids, and the Monday details.",
      audience: "Teens and adults, 13 and up.",
      est_minutes: 20,
      pass_threshold: 70,
      items: [
        {
          kind: "segment",
          title: "Meet me in the garden",
          body: `If you've never been to a sound session, it's natural to wonder what you're walking into. This short course is here to answer that, so you can show up feeling a little more at ease.

You don't need experience, special clothes, or the right words. Come as you are.

One thing we always say: ${DISCLAIMER} A session is a place to rest and reconnect, alongside any care you're already getting.

${CRISIS}`,
        },
        { kind: "lesson", lesson: "eve-sound-session-basics" },
        {
          kind: "segment",
          title: "Bringing the kids",
          body: `Our gatherings are for all ages, and kids under 16 are always free.

Kids have big feelings too, and the garden is a place where they can rest and listen alongside the grown-ups who love them. Before you come, it can help to tell your child what to expect: it will be quiet, there will be bowls that ring, and they can lie down or sit with you.

If your child needs a break, you're always welcome to slip out quietly. If you have questions about whether a session is a good fit for your family, reach out before you come.`,
        },
        { kind: "lesson", lesson: "eve-sound-session-comfort" },
        {
          kind: "segment",
          title: "The Monday details",
          body: `We gather on the 1st and 3rd Mondays of every month, 7:30 to 8:30 PM, at Crenshaw Yoga & Dance, 5426 Crenshaw Blvd, Los Angeles, CA 90043.

There's a $15 suggested donation, and kids under 16 are free. Can't give today? Come anyway.

Come a few minutes early, and bring a mat if you have one. If you need a chair, a quieter spot, or anything else, let us know ahead of time at info@evesgardenofwellness.org or on Instagram at @evesgardenofwellness. It's a good idea to check our site or Instagram before you head out.

We'll see you in the garden.`,
        },
      ],
      offering: {
        delivery: "self_paced",
        schedule_note: "Then join us on the 1st and 3rd Mondays, 7:30 PM, at Crenshaw Yoga & Dance.",
      },
    },
  ],
  offersSignature: [],
};
