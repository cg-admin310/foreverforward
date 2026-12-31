// Story Time with Sprig and Escape Room Tower: the parts of each page that
// show the real game. Every picture and film here was captured from the games
// themselves. Say only what the games do today, or what we'd build on request.

import Image from "next/image";
import { GameFilm, type Chapter } from "@/components/experiences/game-film";
import { StoryAsk } from "@/components/experiences/story-ask";
import { Tower } from "@/components/experiences/tower";
import { H2, H2_LIGHT, WRAP } from "@/components/site/page-parts";
import { cn } from "@/lib/utils";

interface Skill {
  img: string;
  alt: string;
  skill: string;
  title: string;
  body: string;
}

function Skills({ items, className }: { items: readonly Skill[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-6 gap-y-10 sm:grid-cols-2", className)}>
      {items.map((s) => (
        <li key={s.title}>
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#0A1533]">
            <Image src={s.img} alt={s.alt} fill sizes="(min-width: 1024px) 35rem, (min-width: 640px) 50vw, 100vw" className="object-cover" />
          </div>
          <p className="mt-4 font-semibold text-[#8A5300]">{s.skill}</p>
          <h3 className="mt-1 text-xl font-bold text-[#0F1E45]">{s.title}</h3>
          <p className="mt-2 leading-relaxed text-[#4A5677]">{s.body}</p>
        </li>
      ))}
    </ul>
  );
}

const S = "/images/experiences/story";
const STORY_FILM: Chapter[] = [
  { at: 0, title: "The room opens up", body: "The walls fold away, and the story is all around them." },
  { at: 4.7, title: "It's their turn to read", body: "Sprig reads a page, then listens. Each word they read turns green." },
  { at: 10.3, title: "Sprig asks a question", body: "Why was the shark so upset? They think about it and pick an answer." },
  { at: 12.9, title: "They swim with the animals", body: "Wave to a turtle. Ask the shark what he is. They all answer." },
  { at: 21.7, title: "Words open the treasure", body: "Read the last word, the third light comes on, and the chest opens." },
  { at: 27.9, title: "The whales sing them home", body: "The storm passes, the stars come out, and the story ends softly." },
];
const STORY_SKILLS: Skill[] = [
  { img: `${S}/your-turn.webp`, alt: "An open book in the clouds. The words Maya found one red feather have turned green.", skill: "Reading out loud", title: "Words turn green when they read them", body: "Sprig reads a page, then it's their turn. If a page is tricky, Sprig says “So close!” and they try again. Miss it twice, and Sprig reads for a while." },
  { img: `${S}/question.webp`, alt: "A question card over the reef asks: Why was the shark so upset?", skill: "Understanding the story", title: "Sprig stops to ask what they think", body: "What comes next? Why did he do that? What happened first? A miss gets a clue from the story and a second try." },
  { img: `${S}/chest.webp`, alt: "A treasure chest glowing gold on the reef, with three round lights lit on its lock.", skill: "New words", title: "Reading a word opens the lock", body: "Treasure. Brave. Secret. Three words, three lights, and the chest swings open." },
  { img: `${S}/ask-animal.webp`, alt: "A friendly green sea turtle on the reef under a sign that says What are you?", skill: "Science", title: "They ask the animals", body: "Look at a sea turtle and say “What are you?” It answers with something true about itself. There are six sea animals to meet, each with film of the real one." },
];
const COMFORT = [
  { name: "Calm water", does: "Softer sounds, slower animals, fewer fish" },
  { name: "What is next", does: "A picture card shows now, next and then" },
  { name: "More time", does: "Sprig waits twice as long" },
  { name: "Big words", does: "Bigger letters with more space" },
  { name: "Sit down", does: "Every move works from a chair" },
  { name: "No talking", does: "Touch the word instead of saying it" },
];

export function StoryGame() {
  return (
    <>
      <section className="bg-[#062B40] py-16 ff-dark sm:py-20" aria-labelledby="film">
        <div className={WRAP}>
          <h2 id="film" className={H2_LIGHT}>See inside the story</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg leading-relaxed text-[#C3D8E2]">This is the real game. Tap any part to jump to it.</p>
          <GameFilm src="/videos/experiences/story" poster="/videos/experiences/story.jpg" label="Scenes from Story Time with Sprig: a room opens into a story in the clouds, a child's words turn green as they are read, and a reef full of friendly sea animals" chapters={STORY_FILM} />
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="learn">
        <div className={WRAP}>
          <h2 id="learn" className={H2}>What they&apos;re learning while they play</h2>
          <Skills items={STORY_SKILLS} className="mt-10" />
        </div>
      </section>

      <section className="bg-[#E3F2F5] py-16 ff-light sm:py-20" aria-labelledby="ask-sprig">
        <div className={WRAP}>
          <h2 id="ask-sprig" className={H2}>Try three of Sprig&apos;s questions</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg leading-relaxed text-[#33405F]">They come right out of the stories. Two of them have no wrong answer.</p>
          <StoryAsk />
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="fit">
        <div className={`${WRAP} grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-14`}>
          <div>
            <h2 id="fit" className={H2}>It fits the child</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">Tell us about your group and we&apos;ll set it up before they start. Any child can use any of these.</p>
            <p className="mt-4 leading-relaxed text-[#4A5677]">Sprig listens right on the headset. It doesn&apos;t record children&apos;s voices.</p>
          </div>
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {COMFORT.map((c) => (
              <div key={c.name} className="border-t-2 border-[#0B6B58] pt-3">
                <dt className="text-lg font-bold text-[#0F1E45]">{c.name}</dt>
                <dd className="mt-1 leading-relaxed text-[#4A5677]">{c.does}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

const T = "/images/experiences/tower";
const TOWER_FILM: Chapter[] = [
  { at: 0, title: "Solve the door", body: "Two math problems open it. Miss one, and it says “Not quite. Try that one again.”" },
  { at: 4.3, title: "Find the clues", body: "Read the dial. Count the shapes. Remember the numbers for later." },
  { at: 9.5, title: "The floor is flooding", body: "The drain is clogged, and something big and purple is in the water. Meet Gulp." },
  { at: 15.3, title: "Down the drain", body: "Pull out the last clog and the water drops. So does Gulp." },
  { at: 23.6, title: "Jump, then type the code", body: "Hop over the hole in the picture. Your real floor is solid the whole time." },
  { at: 26.1, title: "Made it to the top", body: "The penthouse. No monsters and no puzzles, just the view." },
];
const TOWER_SKILLS: Skill[] = [
  { img: `${T}/door-lock.webp`, alt: "A number pad in the dark. The door lock asks: 5 plus 10 equals what?", skill: "Math", title: "The door is locked with a math problem", body: "Two right answers slide it open. A wrong one just asks again." },
  { img: `${T}/gauge.webp`, alt: "A round dial on a brick wall with its red needle near 3, above a yellow wheel.", skill: "Measuring", title: "Read the dial, then remember it", body: "They match the pipe to the light, read its gauge and turn the wheel. They'll need that number later." },
  { img: `${T}/shapes.webp`, alt: "Bright shapes on a brick wall in a dark hallway.", skill: "Patterns", title: "Count the shapes on the wall", body: "How many circles? How many squares? Put the counts in the right order and the power box opens." },
  { img: `${T}/code.webp`, alt: "The elevator keypad under three colored tiles marked R, Y and B.", skill: "Memory and order", title: "Three numbers, one code", body: "Each clog they pull shows a number. Red, yellow, blue: type them in order and the elevator goes up." },
];
const SCARES = [
  { img: `${T}/gulp-kid.webp`, alt: "A round purple monster with one big eye and goofy teeth.", name: "A little scary", who: "Kid version", body: "Gulp is round, purple and goofy. The learning is built in." },
  { img: `${T}/gulp-adult.webp`, alt: "The same monster drawn as a realistic creature, with wet skin and one glowing orange eye.", name: "Really scary", who: "For older teens and adults", body: "Same tower, same water, very different Gulp. Only when you ask for it." },
];
const ROOMS = [
  { title: "Pick a ready-made room", body: "Choose the subject and the grade. We bring the room that fits, map it to your space and run it." },
  { title: "Have one made for you", body: "Fractions? Vocabulary? The water cycle? Tell us the lesson, and we design the story and the puzzles around it, with up to four character models included." },
];

export function TowerGame() {
  return (
    <>
      <section className="bg-[#08201E] py-16 ff-dark sm:py-20" aria-labelledby="film">
        <div className={WRAP}>
          <h2 id="film" className={H2_LIGHT}>One trip up the tower</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg leading-relaxed text-[#BCD3CF]">This is the real game, in the kid version. Tap any part to jump to it.</p>
          <GameFilm src="/videos/experiences/tower" poster="/videos/experiences/tower.jpg" label="Scenes from Escape Room Tower: a math lock on a dark door, a flooded floor, a goofy purple monster washed down the drain, and a sunny penthouse at the top" chapters={TOWER_FILM} />
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="learn">
        <div className={WRAP}>
          <h2 id="learn" className={H2}>They have to think to get out</h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[#4A5677]">The kid version turns locks into learning. These four are in the game today.</p>
          <Skills items={TOWER_SKILLS} className="mt-10" />
        </div>
      </section>

      <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="try">
        <div className={WRAP}>
          <h2 id="try" className={H2_LIGHT}>Can you get out?</h2>
          <p className="mb-10 mt-3 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">Four floors, four subjects. Here&apos;s a small taste of how your lesson could turn into a key.</p>
          <Tower askHref="#ask" />
        </div>
      </section>

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="scary">
        <div className={WRAP}>
          <h2 id="scary" className={H2}>You pick how scary</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {SCARES.map((s) => (
              <li key={s.name}>
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
                  <Image src={s.img} alt={s.alt} fill sizes="(min-width: 768px) 35rem, 100vw" className="object-cover" />
                </div>
                <p className="mt-4 font-semibold text-[#8A5300]">{s.who}</p>
                <h3 className="mt-1 text-xl font-bold text-[#0F1E45]">{s.name}</h3>
                <p className="mt-2 leading-relaxed text-[#4A5677]">{s.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="rooms">
        <div className={WRAP}>
          <h2 id="rooms" className={H2}>Two ways to do it</h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-2">
            {ROOMS.map((r) => (
              <li key={r.title} className="border-l-4 border-[#F2A93B] pl-5">
                <h3 className="text-xl font-bold text-[#0F1E45]">{r.title}</h3>
                <p className="mt-2 text-lg leading-relaxed text-[#4A5677]">{r.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
