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
    title: "Forever Forward | The Future Belongs to Our Community",
    absolute: true,
    description:
      "Free tech training, hands-on future tech, tech help for organizations and free family events, from a South Los Angeles nonprofit.",
    image: DEFAULT_IMAGE,
  },
  "/about": {
    title: "Our mission",
    description:
      "Why Forever Forward exists and how we work: a South Los Angeles nonprofit putting tomorrow's technology in our community's hands.",
    image: share("about"),
  },
  "/about/travis": {
    title: "Travis (in development)",
    description:
      "Travis is an AI resource manager Forever Forward is building. It isn't live yet. Here's what it's for and how we're building it.",
    image: DEFAULT_IMAGE,
  },
  "/our-work": {
    title: "Our work",
    description:
      "What Forever Forward has built with real organizations around Los Angeles: websites, member systems, AI tools and programs.",
    image: share("our-work"),
  },
  "/accountability": {
    title: "Accountability",
    description:
      "Who runs Forever Forward, how we use money, how we keep young people safe, how we treat everyone fairly, and how we use AI.",
    image: DEFAULT_IMAGE,
  },
  "/accessibility": {
    title: "Accessibility",
    description:
      "How Forever Forward makes its website and free courses usable for everyone, what we know still needs work, and how to ask for help.",
    image: DEFAULT_IMAGE,
  },
  "/how-we-built-this": {
    title: "How we built this",
    description:
      "What Forever Forward's website runs on, how the painted neighborhood and the pictures were made, and where the site uses AI.",
    image: DEFAULT_IMAGE,
  },
  "/proving-ground": {
    title: "Proving Ground: a virtual data center",
    description:
      "Learners practice IT jobs in a virtual data center on Meta Quest 3 headsets, in class, while their instructor starts each job and confirms the result.",
    image: DEFAULT_IMAGE,
  },
  "/for-funders": {
    title: "For funders",
    description:
      "The need in South Los Angeles, our theory of change, the Learning Network and how we measure results, on one page for funders.",
    image: share("for-funders"),
  },
  "/programs": {
    title: "Programs",
    description:
      "Free IT career training, hands-on future tech, youth programs, tech help for organizations and family events. Find the one that fits.",
    image: share("programs"),
  },
  "/programs/tech-for-organizations": {
    title: "Tech help for organizations and businesses",
    description:
      "Bring us the one task that eats your week. We build the fix with your team, often with AI, and stay with it until you can run it.",
    image: share("tech-for-organizations"),
  },
  "/programs/marigold": {
    title: "Marigold: IEP help for parents",
    description:
      "Marigold explains your child's IEP in plain language: what services they get, how often, and what to ask at the next meeting. Free.",
    image: share("marigold"),
  },
  "/programs/commonground": {
    title: "CommonGround: co-parenting, made calmer",
    description:
      "CommonGround is a co-parenting app we partner with, built to take the heat out of raising kids across two homes.",
    image: share("commonground"),
  },
  "/events": {
    title: "Making Moments: free community events",
    description:
      "Free community events from Forever Forward: movie nights with dinner, grown-folks outings, family takeovers and Crown Work.",
    image: share("events"),
  },
  "/events/movies-on-the-menu": {
    title: "Movies on the Menu",
    description:
      "Our flagship free night: dinner, a movie under the stars and your people. Families, couples and neighbors all welcome.",
    image: share("movies-on-the-menu"),
  },
  "/events/off-the-clock": {
    title: "Off the Clock",
    description:
      "Grown-folks time on the calendar: fishing, golf and game nights for moms, dads and adults. Good company, no agenda.",
    image: share("off-the-clock"),
  },
  "/events/family-takeovers": {
    title: "Family Takeovers",
    description:
      "We take over the fun spots, like trampoline parks and bowling alleys. We book it, you bring the whole crew. Free or low-cost.",
    image: share("family-takeovers"),
  },
  "/events/crown-work": {
    title: "Crown Work: a hair day for dads and their kids",
    description:
      "A free hair day for dads and their kids: a barber and a stylist teach the basics, plus free line-ups and ponytails. Date coming soon.",
    image: "/images/events/crown-work-share.jpg",
  },
  "/network": {
    title: "Forever Forward Learning Network: courses that leave you with it done",
    absolute: true,
    description:
      "Free, hands-on courses taught by real instructors in Los Angeles: Father Forward, Tech Ready Youth and Money Moves. Join the network to hear first when enrollment opens.",
    image: share("network"),
  },
  "/network/courses": {
    title: "All courses | Forever Forward Learning Network",
    absolute: true,
    description:
      "Every Forever Forward course: Father Forward and Tech Ready Youth open now, with classes and short self-paced courses on money, family, health and work on the way.",
    image: share("network"),
  },
  "/network/join-the-network": {
    title: "Bring our courses to your organization | Forever Forward",
    absolute: true,
    description:
      "Run your own Learning Network: we train your team to teach Forever Forward's courses, give you the materials and a branded site, and lend laptops and headsets. Learners never pay.",
    image: share("network"),
  },
  "/contact": {
    title: "Contact us",
    description:
      "Call, email or visit Forever Forward in Los Angeles. Ask about programs, tech help for your organization, events or partnering.",
    image: share("contact"),
  },
  "/get-involved/donate": {
    title: "Donate",
    description:
      "Give to Forever Forward: free IT training for adults, robotics and 3D printing for kids, and free community events in Los Angeles.",
    image: share("donate"),
  },
  "/get-involved/sponsor": {
    title: "Sponsor a class",
    description:
      "Sponsor a seat, a cohort, a Future Tech Session or a family night with Forever Forward in Los Angeles, meet our sponsors, and request the sponsorship packet.",
    image: share("for-funders"),
  },
  "/get-involved/volunteer": {
    title: "Volunteer",
    description:
      "Teach a session, mentor a learner, crew a community event or lend your tech and trade skills with Forever Forward in Los Angeles.",
    image: share("volunteer"),
  },
  "/get-involved/partner": {
    title: "Partner with us",
    description:
      "Bring our courses to your members, book a Future Tech session or get tech help for your organization: three ways to work with Forever Forward.",
    image: share("partner"),
  },
  "/get-involved/enroll": {
    title: "Enroll",
    description:
      "Sign up for free Forever Forward programs: IT career training for adults, Future Tech sessions for everyone, and programs for teens.",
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
