import { PAID_TIMES, STAR_BONUS } from "@/lib/lula/level";
import Link from "next/link";
import { AskForm } from "@/components/lula/ask-form";
import { Levels } from "@/components/lula/family/levels";
import { getOpen } from "@/lib/lula/open";
import { getLulaWho, hasFamily } from "@/lib/lula/server";
import type { Open } from "@/lib/lula/open-names";
import { GAMES } from "@/lib/lula/catalog";
import { DAILY_MAX, START_POINTS } from "@/lib/lula/wallet";
import { COOL as COOL_GAME } from "@/lib/lula/little/full-sync";
import { LITTLE } from "@/lib/lula/little/games";
import { SCHOOLS, type School } from "@/lib/lula/school";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/grown-ups");

const ABOUT: Record<School, string> = {
  elementary: "LULA Littles: the Full Sync crew and their game, six short games on Paper Hill, and short classes. Paper Hill and the classes read out loud and aren't timed. The Full Sync game has a heat meter, and if it fills up, kids just try again. Sky Deck, for 3rd to 5th grade, adds harder games and a 3D city to run, fly and race in. No typing and no voice.",
  middle: "The Center: a 3D world where they fix real-world tech, play and build arcade games, and take courses on AI, game making and close reading.",
  high: "The same Center, with their own classmates and educators, and courses on paychecks, credit and arguing with data.",
};
/** "friends, messages and voice", with only what's open. */
const talkList = (o: Open) => {
  const l = ["friends", ...(o.messages ? ["messages"] : []), ...(o.voice ? ["voice"] : [])];
  return l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0];
};
const rules = (o: Open) => [
  ["Try it first, then make a free account", "Without an account, kids get five minutes a day to try the games, stories and lessons. 3rd to 5th graders also get 90 seconds to look around LULA Center. Points and the time they used stay in their own browser, and we don't ask for a name, an age or an email. To keep going, you set up a free account."],
  ["You hold the switches", "A kid can't make their own account. You make yours first, then theirs, and you can switch things off, change the password or delete it any time."],
  ["No ads, nothing to buy", "Outfits, arcade games and rewards come from points, and points come from learning. SOLO parts open up as kids finish fix-it jobs. Nobody can pay for any of it."],
  ["Kids can't post pictures or video", "There's no way for a kid to upload a photo, a video or a file anywhere in LULA. Only educators post videos, and we watch each one first."],
  !o.messages ? ["Set phrases, no typing", "In a room, kids send set phrases like \"Good game\". Typing to each other is closed for everyone right now."] : ["Set phrases first, typing only between friends", "In a room, kids send set phrases like \"Good game\". Two teens can type only after both say yes to being friends, and you and the other parent have both switched messages on."],
  o.messages || o.voice ? [`F${talkList(o).slice(1)} are off until you say yes`, "Each has its own switch in your account, for ages 13 to 17. They start working after we've talked with you once, so we know it's really you."] : ["Meeting friends is off until you say yes", "It has its own switch in your account, for ages 13 to 17. It starts working after we've talked with you once, so we know it's really you."],
  ["Rooms are by code only", "Rooms need a code from a friend at the same school level, hold eight players at most, and close after four hours. Only kids 13 to 17 whose parent or guardian said yes can open or join one. Adults can't."],
  ...(o.deck ? [["3rd to 5th grade has its own rooms", "Sky Deck kids ages 7 to 12 can play together after you say yes and we've talked with you. Everyone in the room is a Sky Deck kid. Nobody from the middle or high school side can get in, and our database checks that every time. No typing and no voice, only set phrases."]] : []),
  ["We play every game first", "Kids can build games and send them in. A game is made of tiles and rules, so it can't hold a picture, a link or code. Somebody at Forever Forward plays it before it opens, and it carries a made-up player name, never a real one."],
  ["Educators go through you", "There's no way for an educator and a kid to message each other here. You ask, and we set it up with you. We read and watch everything they post before it goes up."],
  ["LULA can listen to them read and spell", "A kid can read a page out loud and see which words were heard, or spell a word out loud and see the letters. The mic is on only after they tap it. We never get or keep the sound. Some computers listen by themselves. On devices that use the browser's maker for it, like Apple or Google, it stays off until you switch it on."],
  ["Feelings stay private", "What a kid picks in Reset isn't saved or sent anywhere."],
];

export default async function GrownUpsPage() {
  const [open, who, family] = await Promise.all([getOpen(), getLulaWho(), hasFamily()]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">What your kid gets, and how we keep it safe.</h1>
      <p className="mt-5 max-w-2xl text-xl leading-relaxed text-[var(--soft)]">LULA is a free online world from Forever Forward, a nonprofit. Kids play games, take short courses and do projects that build math, reading, science, speaking up and handling big feelings.</p>

      <section id="safe" className="mt-14 scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">How we keep it safe</h2>
        <dl className="mt-6">
          {rules(open).map(([t, d]) => (
            <div key={t} className="grid gap-1 border-t border-[var(--line)] py-5 sm:grid-cols-[17rem_1fr] sm:gap-8">
              <dt className="text-lg font-bold">{t}</dt>
              <dd className="text-lg leading-relaxed text-[var(--soft)]">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="accounts" className="scroll-mt-32">
        <Levels />
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={family ? "/lula/family" : "/lula/family#set-up"} className="lula-btn">
            {family ? "Open my family page" : "Set up your account"}
          </Link>
          <p className="text-lg text-[var(--soft)]">Free, for kindergarten through age 17.</p>
        </div>
      </section>

      <section id="schools" className="mt-14 scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Three schools</h2>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[var(--soft)]">You pick your kid&apos;s grade, and that puts them in one. Classmates, courses, educators and rooms stay inside it. Move them up any time.</p>
        <dl className="mt-6">
          {SCHOOLS.map((s) => (
            <div key={s.id} className="grid gap-1 border-t border-[var(--line)] py-5 sm:grid-cols-[17rem_1fr] sm:gap-8">
              <dt className="text-lg font-bold">
                {s.name}
                <span className="block font-normal text-[var(--soft)]">{s.grades}</span>
              </dt>
              <dd className="text-lg leading-relaxed text-[var(--soft)]">{ABOUT[s.id]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="loop" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">You see how it&apos;s going</h2>
        <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">Your family page lists what your kid played, finished, made and scored, which educators they follow, and who their friends here are.{open.messages && " It doesn't show what friends type to each other."} Educators can write home to you there. We email you a summary each Sunday, and right away if your kid reports a problem. Kids know you can see it, because we tell them.</p>
      </section>

      <section id="tracks" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Daily tracks, for extra practice</h2>
        <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">You pick reading, spelling or math, and how long: 30, 60, 90 or 180 days. Your kid gets one short lesson a day and a check every week. Tracks are made for 1st, 2nd and 9th grade right now. They&apos;re free. Little kids only see the ones you pick, on My Planet. Teens can pick their own, too. Every week comes with a quick refresher for you, so you can help.</p>
        <Link href="/lula/family/tracks" className="mt-3 inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4">See the tracks</Link>
      </section>

      <section id="points" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Learning earns points</h2>
        <div className="mt-4 space-y-4 text-lg leading-relaxed text-[var(--soft)]">
          <p>
            Lessons, book reports, tutoring, projects and fix-it jobs all pay points. Kids spend them on arcade games and outfits in the game. They start with {START_POINTS}, and games and activities they do on their own can add up to {DAILY_MAX} a day. Anything that teaches is always free to open.
          </p>
          <p>Every point they earn fills their level, and spending never lowers it. Three different activities in a day earns three stars and {STAR_BONUS} extra points. The same activity only pays {PAID_TIMES} times a day. A missed day takes nothing away.</p>
          <p>Winning in the arcade never pays points, and nothing is random: every price is shown first. Videos don&apos;t play on their own, and the feed has an end.</p>
        </div>
      </section>

      <section id="rewards" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Some rewards are real</h2>
        <div className="mt-4 space-y-4 text-lg leading-relaxed text-[var(--soft)]">
          <p>When somebody donates something to Forever Forward, it goes on the shelf, and kids can trade points for it. Some days the shelf is empty. It never costs families anything.</p>
          {!open.prizes && <p className="font-semibold text-white">Asking for rewards is closed for everyone right now. Kids can still earn and save points. Here&apos;s how it works when it&apos;s open.</p>}
          <p>Your kid asks, and you decide. We email you, you say yes or no on your family page, and you choose whether we ship it or hand it over at an event. Only you can type an address, and we erase it once the reward arrives.</p>
          {who !== "parent" && (
            <p>
              <Link href="/lula/rewards" className="font-semibold text-white underline underline-offset-4">
                See how rewards work
              </Link>
            </p>
          )}
        </div>
      </section>

      <section id="planet" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Their planet</h2>
        <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">Every kid grows a small planet. Math adds crystals, words add flowers, science adds trees, talking things out adds little homes, and looking after your mind adds clouds. After a week without learning here it slowly starts to wilt. Points and everything they grew stay put, and one lesson or learning game brings it back, so a break is always fine.</p>
        <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">You see each of your kids&apos; planets at the top of your family page.</p>
      </section>

      <section id="invite" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Bring in another adult</h2>
        <div className="mt-4 space-y-4 text-lg leading-relaxed text-[var(--soft)]">
          <p>The parent who makes a kid&apos;s account can invite other adults by email: another parent, a grandparent, a coach. Most people just follow along. They see the planet, what the kid did and what they&apos;re learning, and they can&apos;t change anything or see friends.</p>
          <p>You can also invite somebody as another parent or guardian. After we&apos;ve talked with them, they can change switches, answer rewards and set up tutoring too. You can remove anyone, any time, and it stops right away.</p>
        </div>
      </section>

      {(open.messages || open.voice) && (
        <section id="voice" className="mt-14 max-w-3xl scroll-mt-32">
          <h2 className="lula-shout text-3xl sm:text-4xl">{open.messages && open.voice ? "Messages and voice" : open.messages ? "Messages" : "Voice"} with friends</h2>
          <div className="mt-4 space-y-4 text-lg leading-relaxed text-[var(--soft)]">
            <p>
              Teens who are friends here can {[open.messages && "type to each other", open.voice && "talk out loud when they're in the same room"].filter(Boolean).join(", and ")}. It&apos;s for ages 13 to 17, and it only works while both parents or guardians have it switched on. You can switch it off any time, see who your kid&apos;s friends are, and remove one for good.
            </p>
            {open.messages && <p>Messages with links, phone numbers, addresses, other apps or slurs are stopped before they send. The check isn&apos;t perfect. Messages go away after 30 days. We don&apos;t show them to you or read them ourselves unless one of the teens reports a problem, and then we get their last 40. Kids know that, because we tell them.</p>}
            {open.voice && <p>The mic starts off every time, and anyone can mute, block, or report someone in a few taps. We get reports right away. We don&apos;t record or listen in.</p>}
            <p>Please talk with your teen about who they play with, and about keeping their name, school and address to themselves.</p>
          </div>
        </section>
      )}

      <section className="mt-14">
        <h2 className="lula-shout text-3xl sm:text-4xl">What each game practices</h2>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[var(--soft)]">At the Center, kids learn how real equipment works before they can take a job, then fix it: servers, solar batteries, network cable, a robot arm, an EV charger and more. It&apos;s practice on a screen. Real panels, batteries and chargers are for licensed adults.</p>
        {([["LULA Littles", [...LITTLE, COOL_GAME]], ["Teens", GAMES.filter((g) => !g.fun)]] as const).map(([side, games]) => (
          <div key={side} className="mt-9">
            <h3 className="text-2xl font-bold">{side}</h3>
            <dl className="mt-4">
              {games.map((g) => (
                <div key={g.id} className="grid gap-1 border-t border-[var(--line)] py-4 sm:grid-cols-[17rem_1fr] sm:gap-8">
                  <dt className="text-lg font-bold">{g.name}</dt>
                  <dd className="text-lg text-[var(--soft)]">{g.skill}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      <section id="give" className="mt-16 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Help pay for tutoring</h2>
        <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">Tutoring is free for families because people give. Gifts to the LULA Fund pay educators for their hours with kids.</p>
        <Link href="/get-involved/donate?fund=tutoring" className="lula-btn mt-6">
          Give to the LULA Fund
        </Link>
      </section>

      <section id="teach" className="mt-16 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Teach on LULA</h2>
        <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">Educators get their own page with their videos, a course builder, and an AI helper that drafts lessons from their plans for them to edit. Everyone who works with young people here does a Live Scan background check first.</p>
        <div className="mt-6">
          <AskForm about="teach" />
        </div>
      </section>
    </div>
  );
}
