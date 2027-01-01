// 9th grade reading, 36 weeks. Every passage was written for LULA. The stories
// are made up. The science, history and money pieces stick to settled facts.

import { ask, vocab, type PassageUnit } from "./content";

const week = (skill: string, teach: string, title: string, text: string, words: string[], asks: string[]): PassageUnit => ({ skill, teach, title, text: text.trim(), vocab: words.map(vocab), asks: asks.map(ask) });

export const READING_9 = [
  // Days 1 to 30
  week("Find the gist", "After each paragraph, stop. Say who or what it's about, and the most important thing it says, in about ten words.", "The Last Bus Home",
    `The 204 bus was supposed to come at 9:40. At 9:55, Marcus was still standing under the broken streetlight, doing the math. If the bus had quit for the night, it was a fifty-minute walk. If it hadn't, and he started walking, he'd watch it roll past him.

A woman in hospital scrubs leaned against the pole. "First week?" she asked. He nodded. "It comes," she said. "It's just never sorry about it."

He laughed for the first time since his shift started. She told him which drivers waited if they saw you running, and which corner store let you stand inside when it rained. None of it was posted anywhere.

At 10:08 the headlights turned the corner. Marcus let her board first. The next Thursday, a kid in a stiff new work shirt stood at the stop, staring at his phone. "First week?" Marcus asked.`,
    ["reluctant|re·luc·tant|not really wanting to do something|She was _ to leave the party because she was having fun.", "predictable|pre·dict·a·ble|easy to guess ahead of time|The ending was so _ that I called it in the first scene.", "residents|res·i·dents|the people who live in a place|The building's _ met to talk about the broken elevator.", "informal|in·for·mal|relaxed, not official|We had an _ chat in the hallway, not a real meeting."],
    ["What's the gist?|Somebody helps Marcus learn the ropes, and he passes it on.|Marcus loses his job because the bus is late.|A woman explains why the city should fix its buses.|Marcus decides to walk home from now on.",
     "Why does Marcus hesitate to start walking?|The bus might pass him.|He's hurt his foot.|He doesn't know the way.|The woman tells him to stay.",
     "\"It's just never sorry about it\" means the bus|runs late and nobody apologizes.|has a rude driver.|is usually on time.|has been canceled.",
     "Which detail best shows the woman knows this stop well?|She knows which drivers wait for you.|She's wearing scrubs.|She leans against the pole.|She boards first.",
     "Why does the author end with Marcus asking the same question?|To show he's now the one who helps.|To show he forgot what she said.|To show that the bus is late again.|To show he's bored."]),
  week("Point to the evidence", "An answer is only as good as the line that backs it up. Before you choose, put your finger on the words that prove it.", "Why Your Phone Dies in the Cold",
    `You're at a night game in January. Your phone says 31 percent. Ten minutes later it's black. Back in the car, you plug it in and it says 28. Where did the battery go, and how did it come back?

Most phones run on lithium-ion batteries. Inside, charged particles called ions travel through a liquid from one side to the other, and that movement lets current flow. Cold slows the chemistry down. The energy is still in there, but the battery can't deliver it fast enough. When the voltage drops too low, the phone shuts itself off to protect its parts.

Warm the battery and the ions speed up, so most of that charge becomes usable again. One warning: don't charge a phone that's below freezing. Charging at that temperature can cause permanent damage. Let it warm up in an inside pocket first, near your body, not on a heater.`,
    ["particles|par·ti·cles|very tiny bits of matter|Smoke is made of _ too small to see one by one.", "deliver|de·liv·er|to bring or supply something|The truck will _ the food by noon.", "permanent|per·ma·nent|lasting for good|The stain was _. Nothing would take it out.", "usable|us·a·ble|in good enough shape to work with|The old bike was rusty but still _."],
    ["What's the gist?|Cold slows a battery's chemistry, so the charge can't get out fast enough.|Phones should be replaced each winter.|Cold empties a battery completely.|Phone makers hide how batteries work.",
     "Why does the phone shut itself off?|To protect its parts when voltage drops|Because the charge is gone|Because the screen freezes|To save your photos",
     "Which line proves the energy wasn't lost?|\"Warm the battery and the ions speed up, so most of that charge becomes usable again.\"|\"Most phones run on lithium-ion batteries.\"|\"Let it warm up in an inside pocket first.\"|\"You're at a night game in January.\"",
     "What does the author do in the first paragraph?|Opens with a puzzle the reader may know|Gives a list of steps|Argues against phones|Defines the key term",
     "Your friend's phone is freezing cold. What would the author tell them first?|Warm it in an inside pocket.|Plug it in right away.|Set it on a heater.|Throw out the battery."]),
  week("Break big words apart", "Long word? Look for a part you know at the front, a part at the end, and read the middle last. Then check that it makes sense.", "The City Under the Trees",
    `On a hot afternoon, two blocks in the same city can feel like two different towns. On one, big trees arch over the sidewalk. On the other, there's asphalt, a bus bench with no roof and nothing to block the sun.

Dark pavement soaks up heat all day and lets it out at night. Trees do the opposite. Their shade keeps sunlight off the ground, and water leaving their leaves cools the air, a bit like sweat cools skin. Scientists call the hotter areas urban heat islands.

The difference isn't random. In many American cities, neighborhoods that were denied investment decades ago have fewer trees today. Planting more sounds simple, but a young tree needs regular water for its first few years, and someone has to do the watering. A tree is a promise. The shade belongs to whoever is standing there twenty years from now.`,
    ["investment|in·vest·ment|money or effort put in so something grows|Learning to code was a good _ of my time.", "urban|ur·ban|having to do with a city|She left the farm for _ life.", "random|ran·dom|happening with no pattern or reason|The winners are picked at _ from a bowl.", "decades|dec·ades|periods of ten years|My grandparents have been married for five _."],
    ["What's the gist?|Trees cool a city, but they aren't shared out evenly, and fixing that takes time.|Trees are too expensive for cities.|Cities should get rid of sidewalks.|Hot weather is getting hard to predict.",
     "How do leaves cool the air?|Water leaves them.|They reflect heat back at the sun.|They make wind.|They soak up asphalt.",
     "What does the author mean by \"The difference isn't random\"?|Past choices caused it.|Nobody knows the cause.|Trees grow where they like.|It changes every day.",
     "Why does the author call a tree \"a promise\"?|The people who benefit come later.|Trees never die.|The city signs a contract.|Planting one is against the rules.",
     "Which would the author most likely support?|Paying people to water young trees|Planting trees and leaving them alone|More dark pavement|Moving bus benches into the sun"]),
  week("Read between the lines", "Writers don't say everything. Take what the text says, add what you know, and ask what must be true.", "Second Chair",
    `Imani had practiced the solo for six weeks. She knew it in the shower. She knew it on the stairs. So when Mr. Okafor read the list, and the solo went to Dani, she said "Congratulations" so fast it came out as one syllable.

At home she put the clarinet in its case and the case in the closet, behind the winter coats. Her grandmother watched this and said nothing. She only turned down the stove.

The night before the concert, Dani called. Her reed had split, and the store was closed. "Yours are the right strength," Dani said. "I know it's a lot to ask."

Imani looked at the closet for a while. Then she moved the coats.

At the concert, second chair, she heard her own reed sing the first note. It was clean. She found that she was leaning forward.`,
    ["syllable|syl·la·ble|one beat in a word|\"Cat\" has one _, and \"kitten\" has two.", "resentment|re·sent·ment|anger that lasts because something felt unfair|He held on to his _ for years after the trade.", "gesture|ges·ture|an act that shows a feeling|Bringing soup was a kind _.", "composure|com·po·sure|staying calm on the outside|The goalie kept her _ even when the crowd booed."],
    ["What's the gist?|Imani is hurt, but she helps her rival anyway.|Imani quits band for good.|Dani steals Imani's clarinet.|A grandmother teaches a girl music.",
     "Why does Imani put the case behind the coats?|She's hurt and doesn't want to see it.|She's hiding it from a thief.|The closet is the driest spot.|Mr. Okafor told her to.",
     "\"Then she moved the coats\" tells us that Imani|decided to help Dani.|was getting cold.|cleaned the closet.|changed her mind about helping.",
     "What does the grandmother's silence suggest?|She understands and gives Imani room.|She didn't notice.|She's angry at Mr. Okafor.|She dislikes the clarinet.",
     "What does \"she was leaning forward\" show about Imani at the end?|She wants the music to go well.|She can't hear.|She's about to leave.|She's hoping for a mistake."]),
  week("Follow cause and effect", "Look for what made what happen. Words like because, so, as a result and led to are signs on the road.", "The Price of Free",
    `An app is free. So how does it pay the people who built it? Often, the answer is you. Many free apps sell ads, and an ad is worth more when it reaches the right person. To learn who that is, the app keeps track of what you tap, how long you stay and sometimes where you are.

This leads to a second effect. If money comes from attention, the app is built to hold it. Videos start by themselves. The feed has no bottom. Red dots ask to be cleared. None of these happened by accident. Each was tested to see whether people stayed longer.

That doesn't make every free app bad. Some are run by nonprofits, and some are honest about what they collect. But it does mean that "free" is a price tag you should turn over and read. You can check an app's permissions, and switch off any it doesn't need.`,
    ["permission|per·mis·sion|being allowed to do something|You need your parent's _ to go on the trip.", "attention|at·ten·tion|keeping your mind on something|The loud crash got everyone's _.", "collect|col·lect|to gather together|We _ cans for the food drive.", "nonprofit|non·prof·it|a group that works for a cause, not to make owners money|The _ gives every dollar to the shelter."],
    ["What's the gist?|Free apps are often paid for with your data and attention.|All apps should cost money.|Apps are built by accident.|Ads always show you what you need.",
     "According to the text, why do apps track what you tap?|So ads reach the right person|To fix broken screens|To save your battery|Because the law says so",
     "What's the effect of earning money from attention?|Apps are designed to keep you there.|Apps get shorter.|Ads disappear.|People stop using phones.",
     "What does \"a price tag you should turn over and read\" mean?|Look into what you're really giving up.|Ask for a refund.|Only buy things in stores.|Free things have a hidden dollar price.",
     "Why does the author include the sentence about nonprofits?|To be fair and show that not every free app is the same|To change the subject|To sell an app|To prove that ads work"]),
  week("What does the author want?", "Ask why this was written: to inform, to persuade, to entertain. Then ask what the author chose to leave in, and why.", "Let Us Sleep",
    `At my school, the first bell rings at 7:30. By 7:45, in first period, I can count the heads on desks. Adults call this laziness. Doctors call it biology.

During the teen years, the body's clock shifts later. Most of us don't get sleepy until close to 11, and we need eight to ten hours. Do the subtraction. To catch a 6:45 bus, we'd have to fall asleep before our brains are ready.

The American Academy of Pediatrics has said that middle and high schools should start no earlier than 8:30. California passed a law in 2019 that set the earliest regular start for most high schools at 8:30 as well. Yes, a later start makes practice end later, and it's hard on some parents' work schedules. Those are real problems. But they're problems adults can solve with a calendar. A tired brain can't be rescheduled.`,
    ["biology|bi·ol·o·gy|the science of living things, or how a body works|In _, we studied how cells divide.", "schedule|sched·ule|a plan of what happens when|My work _ changes every week.", "persuade|per·suade|to talk somebody into something|I tried to _ my mom to let me go.", "regular|reg·u·lar|usual, or happening often|Our _ practice is on Tuesdays."],
    ["What's the gist?|School should start later, because teens' body clocks run late.|Teens should go to bed earlier.|Sports should be canceled.|Buses should be faster.",
     "What did California's 2019 law do?|Set the earliest regular start for most high schools at 8:30|Ended first period|Made practice shorter|Gave teens free buses",
     "Why does the author bring up practice and parents' work?|To admit the other side has real points|To prove that the other side is right|To complain about sports|To explain how buses work",
     "Which word best describes the tone of the last two sentences?|Firm|Playful|Confused|Sorry",
     "What is the author's main purpose?|To persuade|To tell a funny story|To give directions|To compare two schools"]),
  // Days 31 to 60
  week("Use the words around it", "Don't know a word? Read the sentence before and after. The clue is often right there, sometimes as an opposite.", "The Woman Who Counted Stars",
    `Starting in the 1880s, the Harvard College Observatory hired women to study glass photographs of the night sky. They were called computers, because they computed. The work was tedious, hour after hour of tiny dots, and it paid less than an office job.

One of them was Henrietta Swan Leavitt. She studied stars that grow brighter and dimmer in a regular rhythm. Most people saw a long list. She saw a pattern: the brighter the star really was, the longer its rhythm took.

That was profound. If you time a star's rhythm, you can work out its true brightness. Compare that with how bright it looks from Earth, and you know how far away it is. She had found a way to measure space. Edwin Hubble later used her discovery to show that there are galaxies beyond our own. She got little credit while she was alive.`,
    ["tedious|te·di·ous|long, slow and boring|Peeling two hundred potatoes was _.", "profound|pro·found|very deep or important|The speech had a _ effect on me. I changed my whole plan.", "credit|cred·it|praise for something you did|Give her _. The idea was hers.", "galaxy|gal·ax·y|a huge group of stars|Our sun is one star in a _ called the Milky Way."],
    ["What's the gist?|Henrietta Leavitt found the pattern that let people measure distances in space.|Edwin Hubble hired women to study stars.|Glass photographs were hard to make.|Office jobs were boring.",
     "Which words help you understand \"tedious\"?|\"hour after hour of tiny dots\"|\"glass photographs\"|\"night sky\"|\"called computers\"",
     "Why does brightness matter in this passage?|It helps tell how far away a star is.|It tells how old a star is.|It shows which photo is best.|It made the work faster.",
     "\"Most people saw a long list. She saw a pattern.\" What does this show?|She noticed what others missed.|She worked alone.|The list was wrong.|She was bored.",
     "Which fact best supports the idea that she was treated unfairly?|She got little credit while she was alive.|She studied stars that change.|Computers computed.|Hubble studied galaxies."]),
  week("Compare two views", "Two people can look at one fact and see two things. Name what each one wants, and what they'd agree on.", "The Mural on Ninth",
    `The wall on Ninth Street had been blank for thirty years. Then Teo's crew got a permit and painted it: a grandmother with a garden growing out of her hands. People took pictures. A bakery opened across the street.

Mrs. Alvarez, who has lived on Ninth since 1981, liked the grandmother. She didn't like what came next. "First a mural, then a bakery with six-dollar bread," she told the council. "Then my rent goes up. I've seen this movie."

Teo was in the next seat. "We painted it for you," he said. "For the people already here."

"I know you did, mijo. But a wall can't tell who's looking at it."

He thought about that for a week. When he came back, he had no sketches. He had a list of tenants who wanted to talk to the council about rent, and his name was first.`,
    ["permit|per·mit|a paper that says you're allowed|You need a _ to build a deck.", "council|coun·cil|a group chosen to make decisions|The city _ voted to fix the park.", "tenant|ten·ant|a person who pays rent to live somewhere|Each _ has a key to the front door.", "perspective|per·spec·tive|the way one person sees things|From my little brother's _, the slide was a mountain."],
    ["What's the gist?|An artist learns his mural can have effects he didn't intend, and he steps up.|A mural gets painted over.|A bakery sues an artist.|A woman refuses to look at art.",
     "What is Mrs. Alvarez worried about?|Rising rent|The color of the wall|Losing the bakery|Too few pictures",
     "\"I've seen this movie\" means|she knows how this usually goes.|she watched a film about murals.|she's tired of Teo.|the council is late.",
     "What do Teo and Mrs. Alvarez agree on?|The people already living there matter.|The bread is a fair price.|The wall should be blank.|The council did well.",
     "Why does it matter that Teo came back with \"no sketches\"?|It shows he moved from painting to another way of helping.|It shows he lost his supplies.|It shows he quit the council.|It shows he was unprepared."]),
  week("Read the numbers", "A number in a text is there to do a job. Ask: compared to what? Out of how many? Over how long?", "Forty Dollars",
    `Suppose you put $40 of shoes on a credit card and forget about it. The card charges 24 percent interest a year. That sounds like almost ten dollars, which is bad but not a disaster.

Here's the part people miss. Many cards also charge a late fee, and it can be as big as what you bought. Say the fee is $30. Now the forty-dollar shoes cost seventy, and the interest is charged on the new total. Miss again and there may be another fee. The shoes haven't changed. The price has.

Compare that with the card used well. Buy the shoes, pay the full $40 by the due date, and on most cards the interest is zero. The same piece of plastic can be free or expensive. The difference isn't how much you earn. It's whether the bill is paid in full and on time.`,
    ["interest|in·ter·est|the cost of borrowing money|The bank charged _ on the loan.", "percent|per·cent|out of every hundred|Ten _ of 50 is 5.", "disaster|dis·as·ter|something that goes very badly|The cake fell on the floor. What a _!", "expensive|ex·pen·sive|costing a lot|That jacket is too _, so I'll wait for a sale."],
    ["What's the gist?|A credit card can cost nothing or a lot, depending on whether you pay in full and on time.|Nobody should buy shoes.|Cards always charge $30.|Interest is the only cost of a card.",
     "In the example, why do the shoes end up costing seventy dollars?|A $30 late fee|Sales tax|A second pair|The store raised the price",
     "Why does the author use \"The shoes haven't changed. The price has\"?|To make it clear you get nothing extra for the added cost|To say that the shoes wore out|To explain sales|To blame the store",
     "24 percent of $40 is $9.60. Which words in the text match that?|\"almost ten dollars\"|\"the new total\"|\"zero\"|\"as big as what you bought\"",
     "Which action would the author recommend?|Pay the full bill by the due date.|Pay a little each year.|Never open mail from the card company.|Use the card until it's full."]),
  week("Spot the turn", "Words like but, however, still and yet are where the author changes direction. What comes after is usually the point.", "Sharks Should Be Scared of Us",
    `Ask people what scares them about the ocean, and most will say sharks. Movies have helped. Yet worldwide, sharks kill only a handful of people in a typical year. People kill sharks by the tens of millions.

Some are caught on purpose, for meat or fins. Many more are bycatch: animals caught by accident in gear meant for something else. Sharks can't bounce back quickly. Many kinds take years to become adults and have only a few pups at a time.

It's tempting to shrug. Who needs sharks? But sharks help keep an ocean in balance. When they vanish, the animals they used to eat can multiply, and those animals may wipe out the next thing down the chain. Scientists are still working out how far the damage spreads. Still, fewer sharks hasn't meant a safer sea. It has meant a stranger one.`,
    ["typical|typ·i·cal|normal, what you'd expect|On a _ day, I'm home by four.", "multiply|mul·ti·ply|to grow in number|Leave crumbs out, and the ants will _.", "vanish|van·ish|to disappear|The magician made the card _.", "balance|bal·ance|when things are even or steady|He lost his _ and fell off the curb."],
    ["What's the gist?|Sharks are in more danger from us than we are from them, and losing them hurts the ocean.|Sharks are the ocean's worst danger.|Movies should show more sharks.|Shark meat is good for you.",
     "What is bycatch?|Animals caught by accident|A kind of shark|A fishing boat|Baby sharks",
     "Which word signals the author is turning against the common view of sharks?|\"Yet\"|\"Movies\"|\"Some\"|\"Who\"",
     "Why does it matter that sharks have few pups?|Their numbers recover slowly.|They're easier to catch.|They need less food.|They live in groups.",
     "What does the author mean by \"a stranger one\"?|An ocean out of balance|An ocean nobody visits|An ocean full of strangers|A colder ocean"]),
  week("What's the theme?", "A theme is what a story says about life, in a full sentence. \"Family\" is a topic. \"Family is who shows up\" is a theme.", "The Recipe Card",
    `After the funeral, everyone wanted something of Aunt Lou's. Ruth took the good knives. Ray took the radio. Nia, who was fifteen, asked for the recipe box and felt silly about it.

The card for the famous peach cobbler was so stained that she could hardly read it. She followed each step. It came out flat and sour. She tried again on Sunday, and the next Sunday, and she called her uncle Ray, close to tears.

"She never used that card," he said. "She wrote it for the church ladies. Left things out on purpose." He was laughing. "You want to know how she did it? Come over. Bring Ruth. Each of us saw her make it, just not the same parts."

So they stood at one stove, arguing about nutmeg, until the kitchen smelled like August. Nia picked up a pen. Then she put it down and watched.`,
    ["inherit|in·her·it|to be given something by a relative who died|He will _ his grandfather's watch.", "tradition|tra·di·tion|something a family or group does again and again|Tamales in December are a _ at our house.", "deliberate|de·lib·er·ate|done on purpose|It wasn't an accident. It was _.", "nostalgic|nos·tal·gic|missing the past in a warm way|Old songs make my dad _."],
    ["What's the gist?|Nia can't make the cobbler alone, so the family puts the recipe together from memory.|Aunt Lou's knives get lost.|Nia opens a bakery.|The church ladies steal a recipe.",
     "Why didn't the card work?|Aunt Lou had left things out.|The peaches were bad.|Nia skipped a step.|Ray tore it.",
     "Why does Nia put the pen down?|Being there matters more than writing it down.|The pen ran out of ink.|She's angry with Ruth.|She already knows it.",
     "Which is the best theme for this story?|What people leave behind lives in the people they shared it with.|Always follow the recipe.|Cooking is hard.|Older people keep too many secrets.",
     "What does \"smelled like August\" suggest?|It brought back time with Aunt Lou.|The kitchen was too hot.|The food was old.|School was starting."]),
  week("Is that claim backed up?", "A claim is what the author wants you to believe. Look for evidence: facts, examples, experts. No evidence? Then it's only an opinion.", "Should Every Student Take Shop?",
    `Every student should take a class where they build something with their hands. Not because we all need to be carpenters, but because of what it teaches.

Start with math. In a shop class, a fraction isn't a question on a page. Cut a shelf three-eighths of an inch short and it falls off the wall. You remember that. Next, consider work. Electricians, plumbers and welders are needed in every city, and many learn through apprenticeships, where you're paid while you train.

Some say shop takes time away from college preparation. That's a false choice. Engineers use drawings and prototypes. Surgeons need steady hands. And everybody, whatever the job, has to face a thing that doesn't work and ask why.

My own shelf took three tries. It's crooked. It has held up my books for two years, and I've never been as proud of a grade.`,
    ["apprentice|ap·pren·tice|a person who learns a job by doing it with an expert|As an _, she earned money while she learned to weld.", "prototype|pro·to·type|a first version made to test an idea|They tested a cardboard _ before building the real one.", "evidence|ev·i·dence|facts that show something is true|The muddy paw prints were _ that the dog did it.", "preparation|prep·a·ra·tion|getting ready|Good _ made the test feel easy."],
    ["What's the gist?|Every student should take a hands-on class, because it teaches math, work skills and problem solving.|College is a waste of time.|Carpenters earn more than surgeons.|Shelves should be cut by machines.",
     "What makes an apprenticeship different from most classes?|You're paid while you train.|It's only for adults.|It's online.|There are no tools.",
     "Which is evidence, and not just opinion?|Many electricians learn through paid apprenticeships.|Every student should take shop.|I've never been as proud.|That's a false choice.",
     "How does the author answer the college argument?|By showing that college careers use these skills too|By saying college is bad|By changing the topic|By agreeing with it",
     "Why end with the crooked shelf?|It shows what the class meant in real life.|It proves the author is a carpenter.|It admits the class failed.|It explains fractions."]),
  // Days 61 to 90
  week("Track how it's built", "Notice the shape: problem and fix, before and after, step by step, compare. The shape tells you what's coming.", "How a River Caught Fire",
    `On June 22, 1969, the Cuyahoga River in Cleveland, Ohio, caught fire. Oil and trash floating on the water burned for about half an hour. Firefighters put it out, and local papers gave it little room. It wasn't even the river's first fire, or its worst.

What changed was the country. People had started to ask what it meant that a river could burn. A national magazine ran a story on dirty rivers that summer. In 1970, millions of Americans joined the first Earth Day, and the Environmental Protection Agency was created. In 1972, Congress passed the Clean Water Act, which limited what could be dumped in the water.

It took decades and a great deal of money. Today the Cuyahoga has dozens of kinds of fish, and people paddle kayaks where the oil burned. A river doesn't clean itself. Enough people have to be embarrassed.`,
    ["agency|a·gen·cy|an office that does a job for the government|A federal _ checks that our food is safe.", "congress|con·gress|the group elected to make the country's laws|_ voted on the new law.", "environment|en·vi·ron·ment|the air, water and land around us|Littering hurts the _.", "limited|lim·it·ed|kept within a set amount|Seats are _, so come early."],
    ["What's the gist?|A burning river helped push the country to clean up its water.|Cleveland's firefighters were slow.|Kayaks cause pollution.|Earth Day started the fire.",
     "Which came first?|The river fire|The first Earth Day|The Clean Water Act|The EPA",
     "How is the passage organized?|In time order, from a problem to what changed|As a list of fish|As an argument between two people|From the future to the past",
     "Why mention that it wasn't the first fire?|To show that people's attitudes changed, not the river|To show the fire was fake|To blame the newspapers|To explain how oil burns",
     "What does the last line suggest?|Change came because people felt ashamed and acted.|Rivers clean themselves.|People should avoid rivers.|The fire was funny."]),
  week("Read a hard sentence", "When a sentence runs long, find who did what first. Then add the extra parts back one at a time.", "What Douglass Learned",
    `Frederick Douglass was born into slavery in Maryland around 1818. When he was a boy in Baltimore, Sophia Auld, the wife of the man who held him, began to teach him the alphabet. Her husband put a stop to it. Reading, he warned, would make an enslaved person unfit to be a slave.

Douglass, listening, understood that he had just been told the way out. If the man who wanted to keep him enslaved feared books that much, then books were worth having. He traded bread to neighborhood boys for lessons. He copied letters he saw on ship timber.

In 1838 he escaped. Within a few years he was speaking to packed halls, and in 1845 he published the story of his life, naming names, though it put him at risk of being captured. He went on to run a newspaper and to advise a president. It began with a handful of letters somebody tried to take back.`,
    ["enslaved|en·slaved|forced to work with no freedom or pay|_ people resisted in many ways.", "publish|pub·lish|to print something for people to read|She hopes to _ her poems in a book.", "advise|ad·vise|to tell someone what you think they should do|Coaches _ players on what to eat.", "capture|cap·ture|to catch and hold|The team tried to _ the other side's flag."],
    ["What's the gist?|Being forbidden to read showed Douglass how powerful reading was, and he used it to win freedom.|Sophia Auld wrote a famous book.|Douglass sold bread for a living.|Ship timber was covered in poems.",
     "Why did the lessons stop?|Her husband said reading would make him unfit to be enslaved.|Douglass learned too slowly.|They ran out of books.|They moved to a farm.",
     "\"He had just been told the way out.\" What was the way out?|Learning to read|Hiding on a ship|Asking for money|Running that night",
     "Why was publishing his story dangerous?|It could lead people to capture him.|It was full of errors.|Books were against the law.|He'd lose his newspaper.",
     "Which trait does trading bread for lessons best show?|Resourcefulness|Carelessness|Jealousy|Laziness"]),
  week("Hear the tone", "Tone is the author's attitude. Look at word choice. \"Slim\" and \"scrawny\" mean nearly the same thing, and feel nothing alike.", "A Review of My Brother's Cooking",
    `My brother has discovered cooking, and our kitchen may never recover. On Monday he made what he called risotto. I'd call it a rice-based adhesive. We had to soak the pot for two days, and the spoon is still in there as far as I know.

On Wednesday he announced a "deconstructed taco," which is a taco somebody gave up on. He placed a single leaf on top, with tweezers. They were my tweezers.

I should be fair. On Friday I came home late from a bad practice and a worse bus ride, and there was a plate in the oven with foil over it. Plain chicken. Plain rice, each grain on its own. He didn't announce anything. He just said, "You didn't text, so I figured it was one of those."

Four stars. I'm taking one off for the tweezers.`,
    ["announce|an·nounce|to tell people in an official way|They will _ the winner at noon.", "sarcastic|sar·cas·tic|saying the opposite of what you mean, to be funny or sharp|\"Great weather,\" he said in the rain, being _.", "exaggerate|ex·ag·ger·ate|to make something sound bigger than it is|Don't _. You did not wait a million years.", "sincere|sin·cere|honest, really meaning it|Her apology was _, and I forgave her."],
    ["What's the gist?|The writer jokes about a brother's cooking, and then shows how much he cares.|The writer wants to be a chef.|The brother ruins every meal.|The family buys a new pot.",
     "What does \"a rice-based adhesive\" mean?|The rice was as sticky as glue.|The rice was raw.|The rice was for an art project.|The rice was spicy.",
     "Where does the tone change?|At \"I should be fair.\"|At \"On Monday.\"|At \"On Wednesday.\"|At the title",
     "What does \"one of those\" mean?|A bad day|A late bus|A chicken dinner|A new recipe",
     "Why does the joke about the tweezers come back at the end?|It keeps things light after a tender moment.|It shows the writer is furious.|It explains a recipe.|It tells us who won."]),
  week("Weigh the source", "Who wrote it, how do they know, and what do they gain? A source can be right and still want something from you.", "The Supplement Ad",
    `BRAINBOLT: Unlock the 90 percent of your brain you're not using! "I went from Ds to straight As in ten days," says Kyle, 16. Doctors HATE it. Only $49 a bottle, today only.

Read it again, slowly. The first claim is a myth. Brain scans show that we use nearly all of the brain, even during sleep. Next, Kyle. We have no last name and no proof, and ten days is hardly long enough for a report card to come out. "Doctors hate it" names no doctor. "Today only" is there to rush you past the thinking part.

Now look for what's missing. There's no list of what's in the bottle. There's no study. In the United States, companies don't have to prove to the government that a supplement works before they sell it. That's legal. It also means the proving is left to you.`,
    ["claim|claim|something said to be true, with or without proof|His _ that he's never late isn't true.", "myth|myth|a story or idea many people believe that isn't true|It's a _ that toads give you warts.", "supplement|sup·ple·ment|something added to make up for a lack, like a vitamin|The doctor suggested an iron _.", "skeptical|skep·ti·cal|not ready to believe without proof|I was _ of the free cruise, so I hung up."],
    ["What's the gist?|The ad uses common tricks and offers no proof.|BrainBolt works in ten days.|Doctors dislike students.|Supplements are against the law.",
     "What do brain scans show?|We use nearly all of our brain.|We use 10 percent.|We use none in our sleep.|Scans can't tell.",
     "What is \"today only\" meant to do?|Rush you|Save you money|Tell you the store hours|Warn you",
     "Why does the author say \"look for what's missing\"?|What an ad leaves out can matter as much as what it says.|The bottle was stolen.|The ad has spelling errors.|Kyle is missing.",
     "Which question would the author most want you to ask?|What study shows this works?|Does it come in blue?|How fast is shipping?|Is Kyle popular?"]),
  week("Picture the process", "When a text explains how something works, sketch it. Boxes and arrows are enough. If you can't draw it, read it again.", "How a Vaccine Teaches",
    `Your immune system is good at fighting germs it has met before. The trouble is the first meeting. While your body works out how to respond, a dangerous germ can do real harm. A vaccine is a way to have that first meeting safely.

Most vaccines carry a harmless piece of a germ, a weakened form of it, or instructions for making a piece. Your body notices a stranger and responds. It makes proteins called antibodies that fit that germ the way a key fits a lock. You might get a sore arm or a fever for a day. That's the practice drill.

Afterward, some cells remember. If the real germ shows up months or years later, the body answers in hours or days, often before you feel sick. Some memories fade, and some germs change their shape, which is why certain vaccines need a booster or a new version each year.`,
    ["immune|im·mune|protected from a disease|After having chicken pox, most people are _ to it.", "antibody|an·ti·bod·y|a protein that sticks to one kind of germ|Each _ fits just one kind of germ.", "respond|re·spond|to answer or react|The fire crew can _ in four minutes.", "version|ver·sion|one form of something that has others|I like the live _ of the song better."],
    ["What's the gist?|A vaccine lets your body practice on something safe, so it's ready for the real germ.|Vaccines are made of keys.|Fevers cause disease.|The immune system never forgets.",
     "What do antibodies do?|Fit a certain germ|Carry oxygen|Cause germs to grow|Make your arm sore on purpose",
     "What does the author compare a sore arm or a fever to?|A practice drill|A locked door|A stranger|A booster",
     "Why is a new version of some vaccines needed each year?|Some germs change.|People lose the old one.|It tastes better.|Arms heal slowly.",
     "Put it in order: what happens right after the body notices the stranger?|It makes antibodies.|The real germ shows up.|The memory fades.|A booster is given."]),
  week("See the symbol", "When an object keeps coming back in a story, ask what else it stands for.", "The Key",
    `Dre's father mailed him a key. No letter, just a brass key taped to a card that said Soon.

Dre tried it in every lock at his grandmother's: the front door, the shed, the old trunk. It fit nothing. He put it on his ring anyway. In fourth grade he told people it was for a motorcycle. In sixth grade he said a boat. By eighth grade he'd stopped saying anything, but at night, walking home, he held it between his fingers.

His father came back the summer Dre turned fifteen. They sat on the steps. Neither one knew how to start. Finally Dre held out the key. "What's it open?"

His father turned it over for a long time. "An apartment I was going to get," he said. "For us. I lost it before I ever moved in."

Dre nodded. He put the key back on the ring.`,
    ["symbol|sym·bol|something that stands for something else|A dove is a _ of peace.", "anticipate|an·tic·i·pate|to expect and get ready for|Good drivers _ what others will do.", "abandon|a·ban·don|to leave behind for good|Don't _ your project now. You're almost done.", "reunion|re·un·ion|coming together again after time apart|Our family _ fills the whole park."],
    ["What's the gist?|A boy keeps a key from his absent father and finally learns what it was for.|A boy loses a motorcycle.|A father fixes a lock.|A boy opens an old trunk.",
     "What does the key open?|An apartment the father never got to move into|The shed|A boat|The trunk",
     "What does the key stand for?|A promise, and the hope behind it|Money|A prank|Dre's grandmother",
     "Why does Dre's story about the key change over the years?|He's growing up and covering his hurt.|He forgets which key it is.|His father sends new ones.|He gets a boat.",
     "What does putting the key back on the ring suggest?|He's not ready to let go of the hope.|He thinks it will fit the shed.|He's angry about the lock.|He wants to sell it."]),
  // Days 91 to 120
  week("Connect the ideas", "Ask how each paragraph helps the one before it. Does it explain, give an example, or argue back?", "The Invention of the Weekend",
    `There's nothing natural about a weekend. The day comes from the Earth's spin, and the year from its trip around the sun, but no planet takes two days off after five.

People made it. In the 1800s, factory workers often put in ten or more hours a day, six days a week. Workers organized, marched and went on strike for shorter hours. One slogan called for "eight hours for work, eight hours for rest, eight hours for what we will."

Change came in pieces. Some employers gave half of Saturday off. In 1926, Henry Ford closed his car factories on both Saturday and Sunday, partly because workers with free time might want to buy cars. In 1938, a federal law set a standard workweek for many jobs and required extra pay for hours past it.

So when Friday comes, enjoy it. But know that somebody argued for it first.`,
    ["organize|or·gan·ize|to bring people or things together for a purpose|Neighbors will _ a cleanup this Saturday.", "slogan|slo·gan|a short phrase that's easy to remember|The team's _ was on every shirt.", "employer|em·ploy·er|a person or company that hires people|My _ pays me every two weeks.", "federal|fed·er·al|having to do with the whole country's government|The president runs the _ government."],
    ["What's the gist?|The weekend exists because people fought for shorter hours over many years.|Planets control our calendar.|Henry Ford invented Saturday.|Factory work was easy.",
     "Why did Ford give two days off, in part?|Workers with free time might buy cars.|The factory was broken.|A strike forced him to sell.|A law required it in 1926.",
     "How does the first paragraph set up the second?|It shows the weekend isn't natural, so somebody must have made it.|It describes factories.|It explains strikes.|It argues against rest.",
     "What does \"Change came in pieces\" mean?|It happened little by little.|It broke apart.|It was unfair.|It happened overnight.",
     "What does the author want you to feel about the weekend?|Grateful to those who won it|Guilty for resting|Bored|Angry at planets"]),
  week("Summarize, don't retell", "A summary keeps the big idea and drops the small stuff. If you need more than three sentences, cut again.", "The Bridge That Danced",
    `When the Tacoma Narrows Bridge opened in Washington State in July 1940, drivers noticed something odd. In the wind, the road rolled up and down like a wave. They called it Galloping Gertie, and some people drove out just for the ride.

Four months later, on November 7, the wind blew at about 40 miles an hour, which the bridge should have survived easily. Instead the deck began to twist, one side up as the other went down, farther each time. A man crawled off the bridge on his hands and knees. Then the center broke and fell into the water. No person was killed, though a dog left in a car was lost.

The deck had been built thin and light, with solid sides that caught the wind. Engineers learned from it. Today, models of long bridges are tested in wind tunnels before anything is built.`,
    ["engineer|en·gi·neer|a person who designs and builds things|The _ checked the plans for the new road.", "survive|sur·vive|to live through something|Cactus plants can _ with little water.", "solid|sol·id|with no gaps or holes, or firm|The door was _ oak, and very heavy.", "collapse|col·lapse|to fall down suddenly|The tent will _ if you pull that pole."],
    ["Which is the best summary?|A light, thin bridge twisted apart in the wind in 1940, and engineers changed how they test bridges.|Drivers liked a bouncy bridge, and a man crawled off it.|It was windy in Washington in November.|A dog was lost when a bridge fell.",
     "What made the bridge weak in wind?|A thin deck with solid sides|Too many cars|Rusty cables|Cold water",
     "Why do you think it was nicknamed Galloping Gertie?|It moved like a running horse.|A horse was on it.|Gertie designed it.|It was painted brown.",
     "Why is the wind's speed included?|To show that the bridge should have held|To show it was a hurricane|To explain the nickname|To blame the drivers",
     "Which result matters most in this passage?|Engineers now test bridge models in wind.|People stopped driving.|The name was changed.|Dogs were banned from bridges."]),
  week("Argue back", "To answer an argument well, first say it fairly. Then show where it breaks.", "Two Letters About Phones",
    `To the principal: Please ban phones all day, lunch included. I teach sixth period. I compete with a slot machine in every pocket. When we tried phone-free Fridays, I heard something I'd forgotten: students talking to each other. Kids managed for a century without phones at school. They'll survive until 3:15. Ms. Reyes

To the principal: I agree that phones don't belong out in class. But lunch is different. I translate for my mom. When the clinic calls, it's me they need. My friend checks on his little sister. A rule that treats us all as if we're just scrolling doesn't see us. Keep phones away during lessons, and let us have lunch, or give us a phone in the office that we can really use. Amina, 9th grade

The principal read both letters twice. Then she invited the two of them to write the rule together.`,
    ["compete|com·pete|to try to win against others|Twelve schools will _ in the meet.", "translate|trans·late|to change words from one language to another|Can you _ this sign into Spanish?", "compromise|com·pro·mise|a deal where each side gives a little|Our _ was pizza tonight and tacos tomorrow.", "policy|pol·i·cy|a rule or plan a group follows|The store's _ is no returns after 30 days."],
    ["What's the gist?|A teacher wants phones banned all day, a student explains why lunch is different, and they're asked to work it out.|A principal bans all phones.|A student refuses to put her phone away.|A teacher loses her phone.",
     "What do both writers agree on?|Phones shouldn't be out in class.|Phones are fine all day.|Lunch is too short.|The clinic calls too often.",
     "What does \"a slot machine in every pocket\" suggest about phones?|They're built to be hard to put down.|They cost a quarter.|They're loud.|They're a way to win money.",
     "What makes Amina's letter strong?|She admits what's right in the other view and gives real examples.|She insults the teacher.|She uses big words.|She says all rules are bad.",
     "What does the principal's choice show?|She thinks both have a point.|She didn't read the letters.|She agrees only with Ms. Reyes.|She wants to avoid a rule."]),
  week("Look at word choice", "Authors pick one word over others for a reason. Swap in a plain word and see what's lost.", "Octopus",
    `An octopus has three hearts, blue blood and no bones. It can pour itself through a hole not much bigger than its eye, since its beak is the only hard part. It can change color in less than a second, and texture too, going from smooth as glass to rough as coral.

Strangest of all is how it thinks. Most of its nerve cells aren't in its head. They're in its arms, and each arm can taste, touch and make small decisions. Imagine if your hand could find the light switch and decide it liked it.

In aquariums, octopuses have opened jars from the inside, squirted water at people and slipped out at night to eat the neighbors. They do all this in a short life. Many kinds live only a year or two. It's hard to look one in the eye and not feel that someone is home.`,
    ["texture|tex·ture|how something feels to the touch|Sandpaper has a rough _.", "nerve|nerve|a fiber that carries messages in the body|The dentist hit a _, and I jumped.", "flexible|flex·i·ble|able to bend or change easily|Dancers stretch to stay _.", "decision|de·ci·sion|a choice you make|Picking a school is a big _."],
    ["What's the gist?|An octopus has an odd body and a surprising kind of intelligence.|Octopuses make good pets.|Aquariums need better locks.|Octopuses live for decades.",
     "Where are most of an octopus's nerve cells?|In its arms|In its hearts|In its beak|In its skin only",
     "Why \"pour itself\" instead of \"go\"?|It makes the body sound like liquid.|The octopus is wet.|It's spilling something.|It's moving slowly.",
     "What does \"someone is home\" mean?|The animal seems to have a mind.|It lives in a house.|It's hiding.|It wants to leave.",
     "Which detail best supports the idea that an octopus is clever?|It has opened jars from the inside.|It has blue blood.|It has three hearts.|It lives a year or two."]),
  week("Notice who's telling it", "The narrator only knows what they know. Ask what they might be missing, or not admitting.", "Not My Fault",
    `I want to be clear that none of this was my fault. The cart was already rolling. I may have been sitting in it, but it was rolling.

Everyone says I was told to stay by the cereal. What my cousin actually said was "Stay by the cereal," and there's cereal on more than one aisle. So I was technically looking for the right cereal when the hill began. Who builds a store on a hill? Ask yourself that.

The oranges were stacked in a way that invited trouble. I'm not an engineer, but a pyramid, at the end of an aisle? When the manager came over, I was helping. I was holding several oranges.

My cousin has asked me to add that I said "Push me" first. I don't remember it that way. I remember saying it second.`,
    ["narrator|nar·ra·tor|the person telling the story|The _ of the book is a talking dog.", "technically|tech·ni·cal·ly|by the exact rules or facts|A tomato is _ a fruit.", "responsible|re·spon·si·ble|the one to blame, or the one in charge|Who is _ for this mess?", "unreliable|un·re·li·a·ble|not to be trusted or counted on|The old car is _. It stalls twice a week."],
    ["What's the gist?|The narrator keeps making excuses for a crash they helped cause.|A store manager stacks oranges.|A cousin buys cereal.|An engineer fixes a hill.",
     "What was the narrator told to do?|Stay by the cereal|Hold the oranges|Push the cart|Find the manager",
     "How do we know the narrator isn't telling it straight?|The excuses get sillier, and the facts slip out.|The manager writes a letter.|The store is closed.|The oranges are fake.",
     "What does the last line really admit?|The narrator did ask to be pushed.|The cousin is lying.|Nobody said it.|The cart was broken.",
     "Why is this funny?|The reader can see the truth the narrator keeps dodging.|The store is on a hill.|Oranges are round.|The cousin is older."]),
  week("Sort fact from judgment", "A fact can be checked. A judgment says something is good, bad, best or unfair. Good writing uses both. Good readers know which is which.", "The Green Book",
    `In 1936, a mail carrier in Harlem named Victor Hugo Green published a small guidebook. It listed places where Black travelers could eat, sleep, get gas or see a doctor without being turned away. In much of the country, segregation meant a family could drive all day and find no one who would serve them.

Green asked other postal workers and readers to send in addresses. New editions came out for about thirty years. Many of the businesses listed were owned by Black families, and women ran a good number of them, often out of their own homes.

Green wrote that he looked forward to the day when the guide wouldn't be needed. The Civil Rights Act of 1964 made segregation in hotels and restaurants illegal, and the last edition came out a few years later. It may be the only travel guide that hoped to go out of business.`,
    ["segregation|seg·re·ga·tion|keeping people apart by race|_ kept Black and white students in different schools.", "edition|e·di·tion|one printing of a book or paper|This is the third _ of the cookbook.", "illegal|il·le·gal|against the law|Parking there is _, so you'll get a ticket.", "guide|guide|something or someone that shows the way|A _ led us through the cave."],
    ["What's the gist?|Victor Green's guidebook helped Black travelers find safe places during segregation.|Harlem had the best hotels.|Mail carriers wrote travel books.|The Civil Rights Act was a guidebook.",
     "How did Green find places to list?|Postal workers and readers sent them in.|He drove to each one.|Hotels paid him.|The government gave him a list.",
     "Which sentence is a judgment, not a fact you can look up?|\"It may be the only travel guide that hoped to go out of business.\"|\"In 1936, a mail carrier published a small guidebook.\"|\"New editions came out for about thirty years.\"|\"The last edition came out a few years later.\"",
     "Why did Green hope the guide would end?|It would mean people were treated equally.|He was tired of writing.|It lost money.|He wanted to move.",
     "What does the detail about homes show?|Ordinary people made travel possible for others.|Hotels were too fancy.|Homes cost less to build.|Women didn't travel."]),
  // Days 121 to 150
  week("Read like a scientist", "Look for the question, what they changed, what they measured, and how sure they are.", "The Marshmallow Test, Again",
    `In a famous study from around 1970, a researcher at Stanford gave preschoolers a choice: one treat now, or two if they could wait. Years later, the children who waited tended to do better in school. The story spread. Willpower, people said, is destiny.

Then, in 2018, other researchers tried a larger and more varied group of children. They found a link too, but a much smaller one. When they took family background into account, such as income and the mother's education, most of the link went away.

Why would that matter? Think about a child whose grown-ups can't always keep a promise about food. For that child, taking the treat now isn't weak. It's smart. A test that seemed to measure willpower may also have measured how much a child had reason to trust. The first study wasn't useless. It was a first draft.`,
    ["researcher|re·search·er|a person who studies something carefully|The _ asked 500 teens about sleep.", "destiny|des·ti·ny|what is meant to happen to you|He felt it was his _ to sing.", "income|in·come|money that comes in from work or elsewhere|Babysitting is my only _.", "varied|var·ied|made up of many kinds|The menu is _, with food from ten countries."],
    ["What's the gist?|A newer study found that waiting for a treat says less about willpower, and more about a child's life, than people thought.|Children shouldn't eat marshmallows.|Willpower decides everything.|The first study was made up.",
     "How was the 2018 group different?|Larger and more varied|Older|Only rich children|Given no treats",
     "Why might taking the treat now be smart?|The child may have learned that promises aren't always kept.|Marshmallows melt.|Two treats are too many.|The researcher said so.",
     "What does \"It was a first draft\" mean?|Science improves on early answers.|The study was never finished.|It was written in pencil.|It was a school essay.",
     "Which question would best test the new idea?|Do children wait longer for adults who kept an earlier promise?|Which marshmallow tastes best?|How tall are the children?|What color is the room?"]),
  week("Find the mood", "Mood is the feeling the writing gives you. Setting, weather, sounds and short sentences all build it.", "Lights Out",
    `The power went at 8:12. The fridge sighed and stopped. Keisha hadn't known how loud the house was until it quit.

She found the flashlight. It gave her a circle the size of a plate. Outside, the whole block was gone, just a darker dark where the houses should be. Somewhere a dog barked twice and seemed to think better of it.

Then the stairs creaked. Once. She was home alone.

She turned the circle on the hallway. Coats. Shoes. The door to the basement, which she'd closed. It was open now, about as wide as a hand.

"Hello?" It came out as air.

The gap got wider. Two green eyes, low to the ground, caught the light, and the cat walked out with a sock in its mouth, as pleased as a king.

Keisha sat down on the floor and laughed until the lights came back.`,
    ["eerie|ee·rie|strange and a little scary|The empty school was _ at night.", "suspense|sus·pense|the feeling of waiting to find out|The _ was so strong that I covered my eyes.", "relief|re·lief|the good feeling when worry ends|What a _! I found my keys.", "ominous|om·i·nous|seeming to warn that something bad is coming|_ black clouds rolled in over the field."],
    ["What's the gist?|A girl alone in a blackout gets scared by a noise that turns out to be the cat.|A burglar breaks in.|A cat turns off the power.|A girl fixes the lights.",
     "How do the short sentences \"Coats. Shoes.\" affect the reader?|They slow you down and build tension.|They make you laugh.|They explain the weather.|They show she's shopping.",
     "\"It came out as air\" tells us that she|was too scared to speak up.|was whistling.|was yelling.|was tired.",
     "When does the mood change?|When the cat comes out|When the fridge stops|When the stairs creak|When she finds the flashlight",
     "Which detail builds the most fear?|The basement door is open, and she'd closed it.|The flashlight is round.|The cat has a sock.|The lights come back."]),
  week("Test the logic", "An argument can sound right and still be broken. Look for jumps, for \"everybody knows,\" and for only two choices.", "The Debate",
    `"If we let them paint one locker," said Curtis, "next week it's the walls. Then the roof. Then there's no school at all, just paint."

"That's a slippery slope," said Priya. "You skipped about nine steps."

"Well, my brother went to a school with painted lockers, and he got a D in science."

"So paint causes Ds?"

Curtis thought. "Everybody knows a clean locker means a clean mind."

"Who's everybody?"

The club was laughing now, and Curtis was too. He put down his notes. "Fine. Here's my real one. The custodians have to repaint each summer. Nobody asked them."

The room got quiet. Priya wrote that down. "See, that one I have to answer," she said. "That one's good."

Mrs. Tran didn't look up from her desk. "And now," she said, "we're having a debate."`,
    ["logic|log·ic|clear, careful thinking where each step follows|Use _ to solve the puzzle. Don't guess.", "debate|de·bate|a talk where two sides argue by rules|In the _, each side had three minutes.", "assume|as·sume|to think something is true without checking|Don't _ he's mad. Ask him.", "valid|val·id|based on good reasons, or still good to use|Your point is _, so I'll change my plan."],
    ["What's the gist?|Curtis tries several weak arguments before he finds a strong one.|Curtis paints a locker.|Priya quits the club.|Paint lowers science grades.",
     "What's wrong with the argument about his brother?|One thing happening with another doesn't mean it caused it.|His brother isn't real.|Science is easy.|The lockers were blue.",
     "Why is the point about the custodians stronger?|It's a real cost to real people.|It's louder.|It's funnier.|Everybody knows it.",
     "What is a \"slippery slope\"?|Claiming one small step must lead to disaster|A wet floor|A very long speech|A kind of paint",
     "What does Mrs. Tran mean at the end?|They've started to argue with real reasons.|The time is up.|They broke the rules.|She wants quiet."]),
  week("Put two texts together", "When two texts share a topic, ask what each one gives you that the other doesn't.", "Two Looks at a Wildfire",
    `REPORT: The fire began Tuesday around 2 p.m. near a dry creek bed. Winds of up to 60 miles an hour pushed it across 900 acres by nightfall. Officials ordered about 4,000 people to leave. By Friday it was 70 percent contained. Eleven homes were destroyed. No deaths were reported. The cause is under investigation.

TEXT MESSAGES, 2:51 to 4:10 p.m.: "u see the sky" "its orange here" "mom says pack" "what do i take" "idk. shoes. meds. charger" "i got abuelas pictures off the wall" "car wont fit the dog crate" "then no crate. just the dog" "we're leaving" "call me when u get there" "theres ash on the windshield like snow" "where r u" "where r u" "ok. ok. we're at the school. the dog is fine. he threw up on the pictures" "lol" "im crying" "me too"`,
    ["official|of·fi·cial|a person with authority, or something formal|A city _ cut the ribbon.", "investigation|in·ves·ti·ga·tion|a careful search for the facts|After an _, police found the missing bike.", "contain|con·tain|to hold in or keep from spreading|We used towels to _ the spill.", "destroy|de·stroy|to ruin completely|One spark can _ a forest."],
    ["What's the gist of the two together?|One gives the facts of a fire, and the other shows what it was like to run from it.|They disagree about whether there was a fire.|Both were written by officials.|The texts explain how the fire started.",
     "Which fact is only in the report?|Eleven homes were destroyed.|The sky was orange.|The dog got out.|There was ash.",
     "What do the messages give you that the report can't?|How it felt, minute by minute|The size of the fire|The wind speed|The cause",
     "Why is \"where r u\" sent twice?|The friend was worried and got no answer.|The phone broke.|It's a joke.|They were playing a game.",
     "What does \"then no crate. just the dog\" show?|They're choosing what matters most.|They don't like the crate.|The dog ran off.|The car is new."]),
  week("Read a contract", "Fine print is written to be skipped. Go slow. Look for must, may, unless and the dates.", "Before You Sign",
    `MEMBERSHIP AGREEMENT. 1. The first month is free. 2. After the first month, the member will be charged $35 each month unless the member cancels in writing at least 10 days before the next bill. 3. If the member cancels within the first 12 months, a fee of $75 applies. 4. The gym may change its hours or prices with 30 days' notice. 5. Members under 18 must have a parent or guardian sign.

Jaylen read it at the counter, with music thumping. "It's free, right?" he asked. "Totally free first month," said the man, holding out a pen.

Jaylen read number two again. Then number three. If he joined on the first and quit before the second month, he'd still pay. He did the math on the back of the flyer. "Can I take this home?" he asked. The smile on the other side of the counter got a little smaller.`,
    ["agreement|a·gree·ment|a deal between people|We shook hands on our _.", "cancel|can·cel|to call off or end|They had to _ the game because of the rain.", "guardian|guard·i·an|an adult who is legally in charge of a child|A parent or _ must sign the form.", "notice|no·tice|a warning or announcement ahead of time|He gave two weeks' _ before he left the job."],
    ["What's the gist?|A free month comes with costs you only find by reading closely.|Gyms are always free.|Jaylen signs right away.|The man tears up the contract.",
     "How much would it cost to cancel in month three?|A $75 fee|Nothing|$35 only|$10",
     "How must you cancel?|In writing, at least 10 days before the next bill|By phone that day|By not showing up|You can't.",
     "What does \"may\" mean in number four?|The gym is allowed to, but doesn't have to.|It happens in May.|The member decides.|The gym must.",
     "Why does the man's smile get smaller?|He hoped Jaylen would sign without reading.|He's sad that the music stopped.|He lost his pen.|He dislikes flyers."]),
  week("Follow a longer thought", "Some ideas take a whole page to build. After each paragraph, add one line to your gist. Don't start over.", "Why We Yawn",
    `For a long time, people said we yawn to get more oxygen. It sounds right. Then in the 1980s, researchers had people breathe air with extra oxygen, and others breathe air with extra carbon dioxide. Neither one changed how often they yawned. A neat idea had met a plain fact.

So what is a yawn for? One idea is that it cools the brain, the way a fan cools a computer. Another is that it helps the body switch gears, which would explain why athletes yawn before a race as well as people before bed. Neither is settled.

What's clear is that yawns spread. Seeing one, hearing one, or even reading about one can set you off. Some animals, such as chimpanzees and dogs, seem to catch them too. Scientists suspect it has to do with how we tune in to one another.

You've probably yawned by now. Don't take it as an insult. I didn't.`,
    ["oxygen|ox·y·gen|the gas in air that we need to breathe|Fish get _ from water through their gills.", "theory|the·o·ry|an explanation backed by evidence or reasoning|Her _ is that the dog hides the socks.", "contagious|con·ta·gious|spreading easily from one to another|Her laugh was so _ that the whole class joined in.", "suspect|sus·pect|to think something is probably true|I _ that it will rain, so I brought a coat."],
    ["What's the gist?|We still don't know why we yawn, but one old idea was wrong, and yawns clearly spread.|Yawning gives us oxygen.|Only people yawn.|Athletes are tired before a race.",
     "What did the 1980s experiment show?|Extra oxygen didn't change yawning.|Oxygen stops yawns.|Carbon dioxide causes yawns.|People yawn in labs more.",
     "\"A neat idea had met a plain fact\" means|the evidence didn't support the idea.|two scientists met.|the idea was proven.|the lab was clean.",
     "How does the author show that some answers aren't certain?|With words like \"One idea is\" and \"Neither is settled\"|By giving exact numbers|By quoting a dog|By leaving out the experiment",
     "What is the joke at the end?|Reading about yawns made you yawn, so the author isn't offended.|The author fell asleep.|The reader is rude.|The passage is boring on purpose."]),
  // Days 151 to 180
  week("Handle old language", "Older writing uses longer sentences and words that have shifted. Find the plain meaning first, and then ask what it does.", "A Speech in Akron",
    `In 1851, at a women's rights convention in Akron, Ohio, a tall woman stood up to speak. Sojourner Truth had been born into slavery in New York and had won her freedom. Several men at the meeting had argued that women were too weak to vote and needed looking after.

According to a newspaper report printed weeks later, she answered with her own life. She had plowed and reaped and chopped and mowed, she said, and could any man do more than that?

You may know the speech by another name, "Ain't I a Woman?" That version was written down by someone else twelve years later. It gave Truth a Southern way of speaking, though she had grown up in New York and spoke Dutch first. Her own words are harder to find than the legend. Which version gets taught, and who chose it, is part of the story too.`,
    ["convention|con·ven·tion|a large meeting of people with a shared interest|Thousands came to the comic book _.", "legend|leg·end|a famous story that may not be all true|The _ says a ghost ship sails the bay.", "version|ver·sion|one way of telling something|Your _ of the story leaves out the broken window.", "liberty|lib·er·ty|freedom|The bell stands for _."],
    ["What's the gist?|Sojourner Truth gave a powerful speech, and the famous version isn't the earliest record of it.|Sojourner Truth never gave a speech.|Men won the vote in Akron.|A newspaper lost the speech.",
     "How did Truth answer the men?|By describing the hard work she had done|By leaving|By reading a law|By agreeing with them",
     "Why is the Southern way of speaking in the later version a problem?|She grew up in New York and spoke Dutch first.|Nobody in the South could hear it.|Newspapers only printed Dutch.|It was too short.",
     "What does the author want readers to question?|Who gets to record history, and how|Whether women should vote|Whether Ohio is real|Whether Truth was tall",
     "Which source is closest in time to the speech?|The newspaper report printed weeks later|The version from twelve years later|The passage you just read|A movie"]),
  week("See how a poem moves", "Read it out loud once for the sound. Then look at where the lines break, and what repeats.", "What the Corner Knows",
    `The corner knows who's late for work,
who walks like rent is due,
who bought the flowers for a fight
he already knows he'll lose.

The corner knows the ice cream truck,
the siren, and the hymn.
It knew my father, young and loud.
It's quieter since him.

They've painted lines. They've changed the light.
They've named it something new.
The corner keeps its mouth shut tight.
It knew us. And it knew

the girl who jumped rope every day
on chalk she drew alone,
and didn't say a thing the day
she carried boxes home

to someplace else. I passed it once.
I didn't think I'd stay.
The light turned green. The corner held
the chalk I'd left, one day.`,
    ["stanza|stan·za|a group of lines in a poem|The first _ has four lines.", "personify|per·son·i·fy|to write about a thing as if it were a person|When poets say the wind whispers, they _ it.", "imagery|im·age·ry|words that help you see, hear or feel something|The _ was so strong that I could smell the rain.", "rhythm|rhythm|a pattern of beats|Clap along to the _ of the drum."],
    ["What's the gist?|A speaker remembers a street corner that holds their past, even as it changes.|A city fixes a traffic light.|A man sells flowers.|A truck breaks down.",
     "How does the poem treat the corner?|Like a person who remembers|Like a dangerous place|Like a map|Like a store",
     "Who is \"the girl who jumped rope\"?|The speaker, when young|The speaker's sister|A stranger|The driver of the truck",
     "\"who walks like rent is due\" suggests somebody who is|worried.|dancing.|lost.|rich.",
     "What does \"They've named it something new\" suggest?|The neighborhood is changing.|The speaker forgot the name.|The corner moved.|The light is broken."]),
  week("Judge the evidence", "Strong evidence is recent, relevant and comes from more than one place. One story is a start, not a proof.", "Does Homework Help?",
    `Ask whether homework helps, and the honest answer is: it depends on who, and how much.

For high school students, studies often find that those who do homework score somewhat higher. For elementary students, the link is weak or missing. There's a limit, too. A common rule of thumb is ten minutes a night per grade, so about ninety minutes in ninth grade. Past a couple of hours, the gains tend to shrink, while stress and lost sleep go up.

There's a catch in all this. Most of these studies show a link, not a cause. Maybe homework raises grades. Or maybe students who already have a quiet room, internet and time finish more of it. A teacher who wants to know if an assignment works could try a simple test: ask what a student should be able to do afterward that they couldn't do before. If no one can say, skip it.`,
    ["relevant|rel·e·vant|connected to the topic|Stick to _ facts. Your cat isn't part of this.", "assignment|as·sign·ment|a task you've been given|The _ is due on Friday.", "limit|lim·it|the most that is allowed or useful|The speed _ here is 25.", "significant|sig·nif·i·cant|large or important enough to matter|We saw a _ change. Sales doubled."],
    ["What's the gist?|Homework can help older students up to a point, but the studies don't fully prove why.|Homework should be banned.|Young children need two hours a night.|Homework always raises grades.",
     "By the rule of thumb, how much homework fits 9th grade?|About ninety minutes|Ten minutes|Three hours|None",
     "Why does the author bring up a quiet room and internet?|They might explain the better scores.|They're required by law.|They make homework fun.|They're cheap.",
     "What's the difference between a link and a cause?|Two things can go together without one making the other happen.|They mean the same thing.|A link is stronger.|A cause is a guess.",
     "What would the author say to a worksheet with no clear goal?|Skip it.|Assign two.|Make it longer.|Grade it twice."]),
  week("Trace how a character changes", "Compare the first scene with the last. What does the person do now that they wouldn't have done before? What did it?", "Free Throws",
    `Coach made Tasha shoot fifty free throws after every practice. Tasha counted only the misses. "Nineteen," she'd say, and kick the ball.

In the quarterfinal, with two seconds left and her team down by one, she missed both. In the locker room no one blamed her, which was worse.

On Monday she came early. The gym was empty except for a seventh grader at the far hoop, throwing the ball underhand, missing everything, and laughing. "Seven!" the girl yelled.

"Seven misses?"

"Seven that touched the rim! Yesterday was four."

Tasha stood there holding her ball. Then she went to the line. She shot. It rolled around the rim and out. She waited for the old feeling, and it came, but it came slower. She shot again.

"Thirty-three," she told Coach that night.

"Misses?"

"Nope," said Tasha.`,
    ["motivate|mo·ti·vate|to give someone a reason to act|Music helps _ me to run.", "perspective|per·spec·tive|a way of looking at something|Moving away gave me a new _ on home.", "persist|per·sist|to keep going even when it's hard|If you _, you'll get it.", "criticize|crit·i·cize|to point out what's wrong|It's easy to _ and hard to help."],
    ["What's the gist?|A player who only counted her misses learns to count what goes right.|A team wins the quarterfinal.|A coach quits.|A seventh grader joins the team.",
     "What was the seventh grader counting?|Shots that touched the rim|Her misses|Minutes|Laps",
     "Why was it \"worse\" that no one blamed her?|She felt they were being careful with her.|She wanted to be yelled at by fans.|They had left.|They were laughing.",
     "What does \"Nope\" tell us?|She's counting the ones she made.|She missed them all.|She lost count.|She didn't shoot.",
     "What caused the change in Tasha?|Seeing someone enjoy small progress|Losing her ball|A speech from Coach|Winning a game"]),
  week("Argue from a text", "State your claim, give the line that proves it, and then explain the link. Claim, proof, because.", "Who Owns the Moon?",
    `In 1967, the United States, the Soviet Union and other nations signed the Outer Space Treaty. It says that no nation can claim the moon as its own territory. That seemed like enough at a time when reaching the moon at all was barely possible.

It's less clear now. The treaty bars countries from owning the moon, but does that stop a company from digging up ice or metal and selling it? Some nations, including the United States, have passed laws saying that their citizens may keep what they collect in space. Critics answer that owning everything you can carry off is a lot like owning the place.

There's a precedent for sharing. Under the Antarctic Treaty, signed in 1959, countries do science on a whole continent without settling who owns it. But no one had found a cheap way to get rich in Antarctica. The moon will be a harder test.`,
    ["treaty|trea·ty|an agreement between countries|The two nations signed a _ to end the war.", "territory|ter·ri·to·ry|land that belongs to someone|The wolf marked its _.", "precedent|prec·e·dent|an earlier case used as an example|Letting one student retake the test set a _.", "critic|crit·ic|a person who points out problems or judges something|The movie _ gave it one star."],
    ["What's the gist?|An old treaty says no nation can own the moon, but it's unclear who may take things from it.|The United States owns the moon.|Antarctica is for sale.|No one has been to the moon.",
     "What does the 1967 treaty say?|No nation can claim the moon.|Companies own what they find.|Only two nations may land.|Mining is required.",
     "Why is Antarctica mentioned?|It shows that nations have shared a place before.|It has moon rocks.|It's colder.|It's where rockets launch.",
     "What does \"a harder test\" mean?|Money will make sharing more difficult.|Astronauts need to study.|The moon is made of rock.|Treaties are long.",
     "Which line best supports the claim that the law is unsettled?|\"does that stop a company from digging up ice or metal and selling it?\"|\"In 1967, the United States, the Soviet Union and other nations signed\"|\"The Antarctic Treaty, signed in 1959\"|\"reaching the moon at all was barely possible\""]),
  week("Bring it all together", "Gist, evidence, word parts, tone, structure. You have the tools. Pick the one this text needs.", "Letter to Ninth Grade Me",
    `You're going to get lost on the first day and walk into a senior math class. You'll sit there for twenty minutes, too embarrassed to leave. I won't warn you not to. It makes a good story later, and the teacher will remember you, and she'll be the one who writes your letter of recommendation.

You think that everyone else got a set of instructions. They didn't. The loud ones are guessing. The quiet ones are guessing quietly.

You'll fail a test in October, and you'll decide it's a fact about you. It's a fact about October. Go to tutoring. Sit in front. Ask the question you think is dumb, and watch four people write down the answer.

Reading will still be slow for you. Read anyway. One day you'll look up from a page and it will be dark out, and you won't remember learning how. Here's how: like this. A page at a time.`,
    ["recommendation|rec·om·men·da·tion|saying somebody or something is good|On my teacher's _, I got the job.", "embarrassed|em·bar·rassed|feeling shy or ashamed|I was _ when I called my teacher Mom.", "instruction|in·struc·tion|a direction on how to do something|Read each _ before you build the desk.", "reflect|re·flect|to think back carefully|At the end of the day, I _ on what went well."],
    ["What's the gist?|An older self tells a ninth grader that feeling lost is normal and that steady effort works.|A student drops out of math.|A teacher complains about ninth graders.|Tutoring is only for seniors.",
     "Why won't the writer warn the younger self about the wrong class?|Something good came of it.|They forgot the room number.|The teacher asked them not to.|It never happened.",
     "\"It's a fact about October\" means|one bad test doesn't define you.|October is a hard month for everyone.|The test was on the calendar.|The grade was wrong.",
     "Which word best fits the tone?|Warm|Bitter|Scared|Formal",
     "What does the last line do?|It shows that the reader is already doing the thing that works.|It gives a page number.|It ends the friendship.|It warns against reading at night."]),
];

/** Short readings for the first and last checks, two for each 30 days. Nobody sees them in a lesson. */
export interface CheckText { title: string; text: string; asks: ReturnType<typeof ask>[] }
const check = (title: string, text: string, asks: string[]): CheckText => ({ title, text, asks: asks.map(ask) });
export const CHECKS_9: [CheckText, CheckText][] = [
  [check("The New Kid's Lunch", `Every day, Sol ate alone at the table by the trash cans. It wasn't that people were mean. It was that the seats had been decided in some year before Sol came. One Tuesday, a girl with purple glasses dropped her tray across from Sol. "I can't hear myself think over there," she said. They didn't talk much. On Wednesday she came back, and Sol had already moved the backpack off the chair.`,
    ["What's the gist?|Sol, who eats alone, starts to make a friend.|Sol gets in trouble at lunch.|A girl loses her glasses.|The cafeteria is too small.", "Why does Sol eat alone?|The groups were set before Sol came.|People are cruel.|Sol asked to.|Sol is late.", "What does moving the backpack show?|Sol hoped she'd come back.|Sol was leaving.|The chair was broken.|Sol was hiding something.", "\"Decided\" here means the seats were|already taken out of habit.|numbered.|voted on.|for sale."]),
   check("The Corner Chair", `Nobody sat in the barbershop's corner chair. It was Mr. Bell's, and Mr. Bell had been in the hospital since March. Customers waited standing up before they'd use it. In June he came in, thinner, with a cane. The shop went quiet. He looked at the empty chair, and at the three men standing beside it. "You all lose your minds?" he said. "Sit down." But he was smiling when he said it.`,
    ["What's the gist?|A shop saves a sick man's chair until he returns.|A barber buys new chairs.|A man breaks his cane.|Customers leave a shop.", "Why were people standing?|They were saving Mr. Bell's seat.|The chair was dirty.|They were in a hurry.|They were afraid of him.", "What does his smile show?|He's touched by what they did.|He's making fun of them.|He wants a haircut.|He forgot the chair.", "\"The shop went quiet\" shows that people were|moved to see him.|angry.|asleep.|bored."])],
  [check("Honest Numbers", `A headline says, "Ice cream linked to drowning!" It's true that when ice cream sales go up, so do drownings. But ice cream isn't pulling anyone under. Both go up in summer, when it's hot and more people swim. The heat is the cause behind the two of them. When you read that one thing is "linked" to another, ask what else might be moving them both.`,
    ["What's the gist?|Two things can rise together without one causing the other.|Ice cream is dangerous.|Nobody should swim in summer.|Headlines are never true.", "What causes both to go up?|Hot weather|Ice cream|Headlines|Lifeguards", "What does \"linked\" mean here?|They happen together.|They're chained.|One causes the other for sure.|They're opposites.", "What would the author ask about \"Coffee linked to long life\"?|What else do coffee drinkers have in common?|What brand is it?|Does it taste good?|How hot is it?"]),
   check("A Cheaper Ticket", `The city cut bus fares in half, and the next month, more people rode. Success? Maybe. That same month, gas prices jumped, and the college started classes. Any of the three could have filled the buses. To find out, the city could cut fares on some routes and not others, and compare. Until then, the honest answer is that riders went up, and we don't yet know why.`,
    ["What's the gist?|More people rode, but we can't be sure the lower fare caused it.|Lower fares never work.|The college owns the buses.|Gas should be free.", "What else changed that month?|Gas prices rose, and classes began.|The buses were painted.|Routes were cut.|It snowed.", "Why compare routes with and without the lower fare?|To see whether the fare made the difference|To save gas|To help the college|To confuse riders", "\"Success? Maybe.\" shows the author is|careful.|angry.|certain.|joking."])],
  [check("The Night Shift of the Desert", `By day, the desert looks empty. That's because most of its animals are hiding. With the ground hot enough to burn, kangaroo rats stay in cool burrows and owls sit in holes in the cactus. At dusk, the shift changes. The rats come out for seeds. Foxes, whose huge ears shed heat, come out for the rats. Few of them need to find a pond. Kangaroo rats can live almost entirely on water their bodies make from dry seeds.`,
    ["What's the gist?|Desert animals survive by hiding from heat and coming out at night.|Deserts have no animals.|Foxes need ponds.|Cactus is good food.", "How do big ears help a fox?|They let out heat.|They scare rats.|They store water.|They block sand.", "What does \"the shift changes\" compare the animals to?|Workers|Soldiers|Cars|Actors", "Why don't kangaroo rats need a pond?|Their bodies make water from seeds.|They drink at noon.|It rains often.|They eat ice."]),
   check("Life Under the Ice", `From above, a frozen lake looks dead. Under the ice, it's just slow. Water is odd: it's heaviest a little above freezing, so the warmest water of winter sinks and stays at the bottom, and ice floats on top like a lid. That lid keeps the cold air out. Fish rest near the bottom, hardly moving, and need little food. If ice sank instead, lakes would freeze from the bottom up, and very little would live until spring.`,
    ["What's the gist?|Floating ice protects the living things in a lake through winter.|Lakes die each winter.|Fish dislike ice.|Ice is heavier than water.", "Where is the warmest water in winter?|At the bottom|At the top|In the middle of the ice|Nowhere", "What does the author compare ice to?|A lid|A window|A floor|A blanket of snow", "What would happen if ice sank?|Very little would survive.|Fish would grow.|Lakes would be warmer.|Spring would come early."])],
  [check("The Library Card", `When the town library turned her away in 1951, Ms. Hayes didn't argue. She went home and set a shelf on her porch. She asked each neighbor for one book. By summer there were two hundred, and children sat on her steps until dark. Years later the town opened its doors to everyone, and asked her to cut the ribbon. She came. She also left her porch light on that night, as she always had.`,
    ["What's the gist?|Turned away by a library, a woman builds her own for her neighbors.|A woman steals books.|A library burns down.|A town loses its books.", "How did she get the books?|One from each neighbor|From the town|She bought them|She wrote them", "What does leaving the light on suggest?|Her porch library was still open.|She forgot it.|She was scared.|She'd moved.", "Which word best describes Ms. Hayes?|Determined|Careless|Boastful|Timid"]),
   check("The Back Gate", `The pool sign said Members Only, and everyone on Hill Street knew who that meant. So in 1958 Mr. Ortiz dug up his own yard. It took him a year of Sundays. The pool was small and a little crooked. He put in a back gate with no lock. Forty years later, people who'd learned to swim there came to his funeral. One of them, a lifeguard, had brought her whistle.`,
    ["What's the gist?|Shut out of a pool, a man builds one that's open to all.|A man joins a pool club.|A lifeguard loses a whistle.|A yard floods.", "How long did it take to build?|A year of Sundays|A week|Forty years|One summer day", "What does the gate with no lock show?|Anyone was welcome.|He lost the key.|It was broken.|He was careless.", "Why does the whistle matter?|It shows how his pool shaped her life.|It was his.|It was loud.|It was for sale."])],
  [check("The Thirty-Day Rule", `My uncle has a rule for anything that costs more than fifty dollars: write it on the fridge and wait thirty days. If he still wants it, he buys it. Last year the list had a drone, a bread machine and a jacket. He bought the jacket. "The rest of it, I only wanted that day," he says. Stores know this. It's why the clock on the sale page is always counting down.`,
    ["What's the gist?|Waiting before you buy shows what you really want.|Drones cost too much.|Never buy a jacket.|Sales always save money.", "What did he buy last year?|The jacket|The drone|The bread machine|Nothing", "Why does the sale page have a clock?|To stop you from waiting|To tell the time|To end at midnight|To help you plan", "What is the author's view of the rule?|It's wise.|It's silly.|It's too strict.|It's out of date."]),
   check("The Jar", `My aunt keeps her phone in a jar by the door from dinner until bed. At first it was torture, she says. Her hand kept reaching for her pocket. By the second week she'd finished a book. By the fourth, my cousins had started to put theirs in too, though she hadn't asked. Companies pay smart people to keep that screen lit. "I pay a jar," she says. "It cost me two dollars."`,
    ["What's the gist?|Putting the phone away each night gave a family its time back.|Jars cost too much.|Phones should be glass.|The aunt lost her phone.", "What happened by the fourth week?|The cousins joined in.|The jar broke.|She quit.|She bought a phone.", "What does \"Her hand kept reaching\" show?|It was a habit.|She was hungry.|Her pocket was torn.|She was waving.", "What is the author's view of the jar?|It works better than you'd think.|It's cruel.|It's a waste.|It's for children only."])],
  [check("On Being Wrong", `The most useful sentence in science may be "I was wrong." For years, doctors were sure that stomach ulcers came from stress. In the 1980s, two researchers in Australia argued that a germ was behind most of them. Few believed it. One of them, Barry Marshall, drank the germ himself and got sick. Later the two shared a Nobel Prize. The doctors who changed their minds weren't weak. They had followed the evidence to a place they didn't expect.`,
    ["What's the gist?|Good science means changing your mind when the evidence does.|Doctors are usually wrong.|Stress causes ulcers.|Scientists should drink germs.", "What did the two researchers claim?|A germ causes most ulcers.|Stress causes ulcers.|Ulcers aren't real.|Food causes ulcers.", "Why did Marshall drink the germ?|To show that his idea was right|By accident|To win a bet|To get rid of stress", "\"They had followed the evidence\" means they|let facts decide.|went to Australia.|gave up.|guessed."]),
   check("The Map in the Drawer", `In 1912, Alfred Wegener noticed that the coasts of Africa and South America fit like torn paper. He found matching fossils on both sides of the ocean, too, and argued that the continents had once been joined. Other scientists laughed. He couldn't explain what moved them, and that was a fair complaint. Decades after his death, maps of the sea floor showed the answer: it spreads. He'd been right about what, before anyone knew how.`,
    ["What's the gist?|Wegener was right that continents move, though it took decades to explain how.|Africa was once an island.|Fossils can swim.|Maps are often wrong.", "What evidence did he have?|Matching coasts and fossils|A video|Sea floor maps|A letter", "Why did the author call the complaint \"fair\"?|He really couldn't explain the cause.|He was rude.|The fossils were fake.|He was late.", "\"Right about what, before anyone knew how\" means|his idea was true but unexplained.|he made it up.|he forgot the date.|he changed his mind."])],
];
