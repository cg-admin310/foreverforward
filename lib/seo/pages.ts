// Search and link-preview copy for every public page, in one place.
// Each page's metadata is `pageMetadata("/its/path")`. Keep titles under about
// 60 characters (the site name is added after them) and descriptions under
// 160, the first sentence doing the work: Google cuts the rest. Images are
// 1200 x 630 link previews (scripts/art/share-images.ts).
// `npm run check:seo` checks all of it on the live site.

import type { Metadata } from "next";
import { generateSiteMetadata } from "./metadata";

interface PageSeo {
  title: string;
  /** Use the title as-is, without "| Forever Forward" after it. */
  absolute?: boolean;
  description: string;
  image: string;
}

const share = (name: string) => `/images/share/${name}.jpg`;
const DEFAULT_IMAGE = "/images/brand/ff-social-og.jpg";

export const PAGES: Record<string, PageSeo> = {
  "/": {
    title: "Forever Forward: Free Tech Classes & Family Nights in South LA",
    absolute: true,
    description:
      "Free tech classes, job simulators, career training and family movie nights in South Los Angeles, plus hands-on AI and tech help for local organizations.",
    image: DEFAULT_IMAGE,
  },
  "/about": {
    title: "About Forever Forward, a South LA Tech Nonprofit",
    absolute: true,
    description:
      "How a dad who ran data center and IT systems started Forever Forward in 2023, and how it grew from fathers to the whole South Los Angeles community.",
    image: share("about"),
  },
  "/about/travis": {
    title: "Travis: AI Help Finder for LA (In Development)",
    description:
      "Travis is an AI resource manager Forever Forward is building to match people in Los Angeles to housing, food, job and child care help. Not live yet.",
    image: DEFAULT_IMAGE,
  },
  "/our-work": {
    title: "Our Work: Tech for LA Nonprofits and Groups",
    description:
      "Websites, member systems, AI tools and courses Forever Forward built with real Los Angeles organizations, and what changed for each one of them.",
    image: share("our-work"),
  },
  "/accountability": {
    title: "Accountability, Safety and Privacy",
    description:
      "Who runs Forever Forward, how we handle money, how we keep young people safe with Live Scan checks, how we treat everyone fairly, and how we use AI.",
    image: DEFAULT_IMAGE,
  },
  "/accessibility": {
    title: "Accessibility",
    description:
      "How Forever Forward makes its website and free courses usable for everyone, what we know still needs work, and how to ask for help.",
    image: DEFAULT_IMAGE,
  },
  "/how-we-built-this": {
    title: "How We Built This Site",
    description:
      "What Forever Forward's website runs on, how the painted South LA neighborhood and the pictures were made, and every place the site uses AI, in plain words.",
    image: DEFAULT_IMAGE,
  },
  "/proving-ground": {
    title: "Proving Ground: job simulators for tech | Forever Forward",
    absolute: true,
    description:
      "Practice the job before you get the job: run a data center, fix an office outage, build a gaming PC and stream a tournament in hands-on labs in every course.",
    image: DEFAULT_IMAGE,
  },
  "/for-funders": {
    title: "Fund Tech Education in South LA: For Funders",
    description:
      "Why tech skills pay off in South Los Angeles, with sourced figures, our logic model, the outcomes we measure, our curriculum and who's accountable.",
    image: share("for-funders"),
  },
  "/programs": {
    title: "Free family and tech programs in LA",
    description:
      "Free, in-person programs across Los Angeles: dinner-and-a-movie nights, hair days for dads and kids, hands-on AI and robot sessions, and kids' story workshops.",
    image: share("programs"),
  },
  "/programs/tech-for-organizations": {
    title: "AI and tech help for LA organizations",
    description:
      "Bring us the one task that eats your week. We build the fix with your team, often with AI, and leave you able to run it. For LA nonprofits and churches.",
    image: share("tech-for-organizations"),
  },
  "/programs/marigold": {
    title: "Marigold: free IEP help for parents",
    description:
      "Upload your child's IEP and Marigold explains it in plain language: the goals, the services, who is responsible and what to ask at the next meeting. Free.",
    image: share("marigold"),
  },
  "/programs/commonground": {
    title: "CommonGround: a calmer co-parenting app",
    description:
      "A co-parenting app we partner with: it cools tense messages, keeps pickups and costs straight, and keeps kids out of the middle. Free to start, no card needed.",
    image: share("commonground"),
  },
  "/events": {
    title: "Free family events in Los Angeles",
    description:
      "Movie nights with dinner, hair days for dads and their kids, grown-folks outings and family takeovers of LA's fun spots. See what's next and save your seat.",
    image: share("events"),
  },
  "/events/movies-on-the-menu": {
    title: "Movies on the Menu: free LA movie nights",
    description:
      "A chef-made dinner, a movie under the stars and your crew on the big screen. A free night out in Los Angeles for families, couples and neighbors. Get the date.",
    image: share("movies-on-the-menu"),
  },
  "/events/off-the-clock": {
    title: "Off the Clock: outings for LA grown folks",
    description:
      "Fishing trips, golf, game nights and more for moms, dads and grown folks in Los Angeles. Good company, a few new skills and no agenda. See the next outing.",
    image: share("off-the-clock"),
  },
  "/events/family-takeovers": {
    title: "Family Takeovers: family days out in LA",
    description:
      "We book the whole fun spot (bowling, trampoline parks, VR arcades, beach days) and you bring everybody. Free family days out across Los Angeles. See the next one.",
    image: share("family-takeovers"),
  },
  "/events/crown-work": {
    title: "Crown Work: a hair day for dads and kids",
    description:
      "A free hair day in LA for dads, granddads and uncles: a barber and a stylist teach the basics, and kids get line-ups and ponytails. Get the date first.",
    image: "/images/events/crown-work-share.jpg",
  },
  "/network": {
    title: "Free classes in LA | Forever Forward Learning Network",
    absolute: true,
    description:
      "Hands-on classes for young adults and adults in LA, taught in person and free for learners. Start with The Father Forward Project. Join now to hear first.",
    image: share("network"),
  },
  "/network/courses": {
    title: "All courses for adults in LA | Forever Forward",
    absolute: true,
    description:
      "Every Forever Forward course for young adults and adults: Father Forward ready now, plus classes on money, family, health and work on the way.",
    image: share("network"),
  },
  "/network/join-the-network": {
    title: "Become a Learning Network partner | Forever Forward",
    absolute: true,
    description:
      "Run your own branded Learning Network: we train your instructors, hand you every session and Proving Ground, and lend laptops and headsets. Learners never pay.",
    image: share("network"),
  },
  "/lula": {
    title: "LULA: free learning games and courses for kids",
    description:
      "Fix a new planet in 3D, play and build games, and take short courses. Free for elementary, middle and high school. No sign-in to play, no ads.",
    image: "/images/lula/outpost.jpg",
  },
  "/lula/outpost": {
    title: "The Outpost: fix a new world in 3D",
    description:
      "An open 3D world for middle and high schoolers. Be the tech intern on a new planet: fix servers, solar batteries, cable, a robot arm and more, with a drone pal. Free.",
    image: "/images/lula/outpost.jpg",
  },
  "/lula/arcade": {
    title: "The LULA arcade: free games for teens",
    description:
      "Learning games, just-for-fun games, and games other kids made. No ads, no money. Learning earns the points you play with. Free in your browser.",
    image: "/images/lula/outpost.jpg",
  },
  "/lula/make": {
    title: "Game Lab: make your own game, free",
    description:
      "Paint levels, set the rules and play your own game in the browser. With an account, middle and high schoolers can send one in for the arcade. No code needed.",
    image: "/images/lula/outpost.jpg",
  },
  "/lula/center": {
    title: "The LULA Center: a 3D world to explore",
    description:
      "Fly over a 3D plaza, then walk into an arcade with bowling and air hockey, a mall, a theater with four screens and a museum. Free, in your browser.",
    image: "/images/lula/center.jpg",
  },
  "/lula/explore": {
    title: "Take apart a drone, a rocket and an electric car",
    description:
      "Pull apart 3D models of a drone, Mars rover, wind turbine, rocket and electric car. See what each part does, then test it. Free for grades 6 to 12.",
    image: "/images/lula/center.jpg",
  },
  "/lula/projects": {
    title: "Free projects for middle schoolers",
    description:
      "Grow lettuce in a jar with no dirt, test a paper bridge, map your Wi-Fi, price a day out and more. Nine hands-on projects with every step. Free to use.",
    image: "/images/lula/center.jpg",
  },
  "/lula/rewards": {
    title: "LULA rewards for teens: points you earn by learning",
    description:
      "Teens earn points for courses, projects, book reports and tutoring, then trade them for shoes, tech, tickets and more, with a parent or guardian's yes. Always free.",
    image: "/images/lula/center.jpg",
  },
  "/lula/reports": {
    title: "Turn in a book report and earn points",
    description:
      "Read any book, answer three questions and send it in. Somebody at Forever Forward reads each report, and each one we approve pays 150 points.",
    image: "/images/lula/center.jpg",
  },
  "/lula/little/rewards": {
    title: "LULA Littles prize wall: rewards for grades K to 5",
    description:
      "Kids in kindergarten to 5th grade earn points for lessons, games and book reports, then pick a real prize with a parent or guardian's yes. Always free.",
    image: "/images/lula/elementary-arrival-small.webp",
  },
  "/lula/little/teachers": {
    title: "LULA Littles teachers for kindergarten to 5th grade",
    description:
      "Meet the teachers for LULA Littles, try something each one made, and have a grown-up ask for a time. A parent or guardian sets up every session.",
    image: "/images/lula/elementary-arrival-small.webp",
  },
  "/lula/educators/feed": {
    title: "The feed: tips and puzzles from LULA educators",
    description:
      "Short tips, puzzles and behind the scenes from the people who teach on LULA. Forever Forward reads each post before it goes up, and the feed has an end.",
    image: "/images/lula/center.jpg",
  },
  "/lula/educators": {
    title: "LULA educators: videos and tutoring",
    description:
      "Find a LULA educator for 6th to 12th grade by subject, day and how they teach, then try what they post. A parent or guardian sets up every session.",
    image: "/images/lula/center.jpg",
  },
  "/lula/courses/tech-ready-youth": {
    title: "Tech Ready Youth: free teen tech class in LA",
    description:
      "Seven sessions for ages 13 to 18: take a laptop apart, connect a ship from space, program a robot and print in 3D. Free, in person, with an instructor.",
    image: "/images/programs/try-robotics.jpg",
  },
  "/lula/courses/press-start": {
    title: "Press Start: free esports class for LA teens",
    description:
      "Ages 13 to 18. Build a gaming PC, cable a LAN, set up a live stream, then run a real esports tournament for your community. Free, taught in person.",
    image: "/images/network/labs/gaming-pc.jpg",
  },
  "/lula/courses": {
    title: "Free middle and high school courses",
    description:
      "How AI works, making a game, reading a paycheck, arguing with data. Short self-paced courses aligned to Common Core and CSTA, with a check before and after.",
    image: "/images/lula/center.jpg",
  },
  "/lula/little": {
    title: "Free learning games for kindergarten to 5th grade",
    description:
      "Meet the Full Sync crew, play six games on Paper Hill and take short classes that read out loud. Free for kindergarten to 5th grade. No sign-in and no ads.",
    image: "/images/lula/center.jpg",
  },
  "/lula/little/full-sync": {
    title: "Full Sync in LULA Littles: meet the crew",
    description:
      "Meet Zai, Nari, Omarian and Kairon, tap to turn on their armor, and play the free Full Sync game. For kindergarten to 5th grade. No sign-in and no ads.",
    image: "/images/lula/full-sync-flight.webp",
  },
  "/lula/little/classes": {
    title: "Free classes for kindergarten to 5th grade",
    description:
      "Short classes kids can read or hear: grow your own food, how computers stay cool, and how to boss a robot. Each lesson ends with something to try at home.",
    image: "/images/lula/elementary-arrival-small.webp",
  },
  "/lula/little/planet": {
    title: "A little planet that grows when kids learn",
    description:
      "Every kid in LULA Littles gets a planet with a light inside. Learning games and classes make it grow. Free for kindergarten to 5th grade, with no sign-in.",
    image: "/images/lula/elementary-arrival-small.webp",
  },
  "/lula/base": {
    title: "Your home base for middle and high school",
    description:
      "Look after a planet that grows when you learn, pick up a job at the Outpost, meet friends at the Center and build a game for the arcade.",
    image: "/images/lula/outpost.jpg",
  },
  "/lula/grown-ups": {
    title: "LULA for parents and educators",
    description:
      "How LULA keeps kids safe: no account to play, no ads, no typed chat, and friends or voice only when you switch them on. Plus what each game practices.",
    image: "/images/lula/center.jpg",
  },
  "/lula/family": {
    title: "LULA accounts for parents and guardians",
    description:
      "Most of LULA is open to every kid. Set up a free parent or guardian account to add your kid, choose what they can do, and see how they're doing.",
    image: "/images/lula/center.jpg",
  },
  "/contact": {
    title: "Contact Forever Forward in South Los Angeles",
    absolute: true,
    description:
      "Call, email or visit our South LA office on Gramercy Place. Ask about classes, events, tech help for your organization, volunteering or partnering with us.",
    image: share("contact"),
  },
  "/get-involved/donate": {
    title: "Donate to free tech classes in Los Angeles",
    description:
      "Give any amount to Forever Forward, a 501(c)(3) in Los Angeles: free tech classes for adults and teens, kids' programs and family nights. One time or monthly.",
    image: share("donate"),
  },
  "/get-involved/sponsor": {
    title: "Sponsor a class for fathers or teens in LA",
    description:
      "Sponsor a seat, a class of fathers or teens, a Future Tech Session or a family night in Los Angeles. Name it if you like, get a report, and request the packet.",
    image: share("for-funders"),
  },
  "/get-involved/give-products": {
    title: "Give products kids can earn by learning",
    description:
      "Donate shoes, clothes, tech, books, tickets or discounts to Forever Forward in Los Angeles. Kids earn points by learning, then trade them for what you gave.",
    image: share("for-funders"),
  },
  "/get-involved/volunteer": {
    title: "Volunteer in Los Angeles: teach, mentor, crew",
    description:
      "Volunteer with Forever Forward in Los Angeles: teach a session, mentor a learner, crew a family night or lend your tech and trade skills. We train you first.",
    image: share("volunteer"),
  },
  "/get-involved/partner": {
    title: "Partner with us: host a program in LA",
    description:
      "Host a Future Tech session, co-run a program or get tech help for your nonprofit, church or school in Los Angeles. To teach our courses, join our network.",
    image: share("partner"),
  },
  "/get-started": {
    title: "Get started with free classes and programs in LA",
    description:
      "Here for your child or teen, for yourself, or for your organization? Pick one and we'll show you where to start. Free for families in Los Angeles.",
    image: share("enroll"),
  },
  "/families": {
    title: "Free programs for kids, teens and parents in LA",
    description:
      "LULA for kindergarten to 12th grade, hands-on classes for teens, story and robot programs in the neighborhood, and free help for parents. Los Angeles.",
    image: "/images/lula/outpost.jpg",
  },
  "/adults": {
    title: "Free classes and career help for adults in LA",
    description:
      "Free in-person classes for young adults and adults in Los Angeles, job simulators to practice on, and a case manager to help you plan what's next.",
    image: share("network"),
  },
  "/get-involved/enroll": {
    title: "Join a free tech class or program in LA",
    description:
      "Sign up for free classes and programs in Los Angeles: Father Forward for adults, Tech Ready Youth for teens, Stories from My Future and Future Tech sessions.",
    image: share("enroll"),
  },
};

/** Metadata for a page in PAGES. */
export function pageMetadata(path: keyof typeof PAGES): Metadata {
  const p = PAGES[path];
  return generateSiteMetadata({
    title: p.title,
    absolute: p.absolute,
    description: p.description,
    image: p.image,
    path: path === "/" ? "" : path,
  });
}
