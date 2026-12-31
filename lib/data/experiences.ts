// The three programs we bring to a school or an organization: we carry in the
// equipment, set up the room and run it. Pages at /experiences, the request
// form and Travis all read from here. Quoted privately, so no prices here.
//
// Say only what we do. No made-up escape room titles, and no promise that
// every child wears a headset (makers set their own age limits).

export interface Experience {
  /** /experiences/<slug> */
  slug: string;
  /** The value saved with a request. Never change one once it's live. */
  id: "bring_proving_ground" | "bring_story_time" | "bring_escape_tower";
  name: string;
  who: string;
  /** One line for cards and menus. */
  line: string;
  title: string;
  body: string;
  facts: { label: string; value: string }[];
  /** How the visit goes, in order. */
  visit: { title: string; body: string }[];
  weBring: string[];
  youProvide: string[];
  faqs: { q: string; a: string }[];
  ages: string;
}

const QUOTE = {
  q: "What does it cost?",
  a: "We send your organization a quote after a short call, based on your group and your dates. The people who take part never pay, and a sponsor can cover the visit.",
};

export const EXPERIENCES: Experience[] = [
  {
    slug: "proving-ground",
    id: "bring_proving_ground",
    name: "Proving Ground at your place",
    who: "Teens and adults in job training",
    line: "Our data center simulation, brought to you. Four hours, up to 10 people.",
    title: "A data center, set up in your training room.",
    body: "Your group puts on headsets and works in a virtual data center. We bring the equipment, set up the room, teach the lesson and handle every bit of tech support. You bring the people.",
    facts: [
      { label: "How long", value: "4 hours" },
      { label: "Group size", value: "Up to 10 people" },
      { label: "Where", value: "Your site" },
    ],
    visit: [
      { title: "We set up", body: "Our team arrives early, brings in the equipment and gets the room ready." },
      { title: "We teach", body: "A lesson in plain language: what a data center does, and who keeps it running." },
      { title: "They do the job", body: "Rack and cable a server, swap a failed drive, answer a helpdesk ticket. Mistakes are safe here." },
      { title: "We look back together", body: "What went well, what was hard, and what the work looks like as a career." },
    ],
    weBring: ["The headsets and everything that runs them", "A trainer to teach the lesson", "Tech support in the room the whole time", "Setup and pack-up"],
    youProvide: ["A room with space to move around", "Power outlets", "Up to 10 people", "Someone from your team who knows the space"],
    faqs: [
      { q: "Do people need tech experience?", a: "No. It starts from the beginning, and the trainer helps everyone through it." },
      { q: "Can you add it to a program we already run?", a: "Yes. It fits job training, reentry, workforce and youth programs. Tell us what your group is working on and we'll shape the lesson around it." },
      QUOTE,
      { q: "What if more than 10 people want in?", a: "Tell us how many. We can plan more than one visit." },
    ],
    ages: "Teens and adults",
  },
  {
    slug: "story-time-with-sprig",
    id: "bring_story_time",
    name: "Story Time with Sprig",
    who: "Ages 7 to 10",
    line: "A story kids step into, with reading, math and coloring. About two hours.",
    title: "Sprig reads the story. The kids step inside it.",
    body: "Sprig is our friendly reading robot. We bring the equipment and turn your room into the story, so kids don't just listen. They help it along. Then they read, count and color what they saw.",
    facts: [
      { label: "How long", value: "About 2 hours" },
      { label: "Who it's for", value: "Ages 7 to 10" },
      { label: "Where", value: "Your school or site" },
    ],
    visit: [
      { title: "Meet Sprig", body: "Kids say hello and hear what the story is about." },
      { title: "Step into the story", body: "Sprig reads out loud while the world comes alive around them, and they help move it along." },
      { title: "Read and count", body: "Short reading and math activities that come right out of the story." },
      { title: "Color it", body: "They color what they saw, and talk about the part they liked best." },
    ],
    weBring: ["The equipment that brings the story to life", "Sprig, and the story", "Reading, math and coloring activities", "Our team, to set up and run it"],
    youProvide: ["A room with floor space to sit and move", "Tables for coloring", "Power outlets", "One of your staff in the room the whole time"],
    faqs: [
      { q: "Do the kids wear headsets?", a: "We match the equipment to the age of your group and go over it with you first. Headset makers set their own age limits, and we follow them." },
      { q: "Can you do more than one class in a day?", a: "Tell us how many classes you have, and we'll plan the day with you." },
      { q: "Who is with the children?", a: "Our team runs it, and one of your staff stays in the room. Everyone from our team who works with kids completes a Live Scan background check and mandated-reporter training first." },
      QUOTE,
    ],
    ages: "Ages 7 to 10",
  },
  {
    slug: "escape-room-tower",
    id: "bring_escape_tower",
    name: "Escape Room Tower",
    who: "4th grade and up",
    line: "Math locks, a flooded floor and one goofy monster. Pick a room, or have one built on your lesson.",
    title: "They learned it in class. Now they need it to get out.",
    body: "Escape rooms built around reading, math, science, history and more. We map the game onto a real room at your site and run it, so students use what they learned to solve their way out.",
    facts: [
      { label: "A turn takes", value: "15 to 20 minutes" },
      { label: "Players", value: "Up to 4 at a time" },
      { label: "Who it's for", value: "4th grade and up" },
    ],
    visit: [
      { title: "Choose a room", body: "Pick one that's ready to go, or have us make one for your lesson." },
      { title: "We map it to your space", body: "We come out and fit the game to the real room your students will play in." },
      { title: "Groups take turns", body: "Up to four students play at a time while our team runs the game." },
      { title: "The lesson sticks", body: "It works best right after a unit, when students have something to prove." },
    ],
    weBring: ["The equipment and the game", "Our team, to map the room", "Someone to run every round", "Setup and pack-up"],
    youProvide: ["A room we can map ahead of time", "Power outlets", "A plan for who plays when (we'll help)", "One of your staff in the room, for groups under 18"],
    faqs: [
      { q: "Can you build one for our lesson?", a: "Yes. Tell us the subject, the grade and what students should know by the end. A custom room can include up to four character models." },
      { q: "How many students can play in a day?", a: "Up to four at a time, about 15 to 20 minutes a group. Tell us your class size and we'll work out the schedule." },
      { q: "Is it only for schools?", a: "No. After-school programs, churches, camps and other organizations can book it too." },
      QUOTE,
    ],
    ages: "4th grade and up",
  },
];

export const EXPERIENCE_IDS = EXPERIENCES.map((e) => e.id) as [Experience["id"], ...Experience["id"][]];
export const experienceBySlug = (slug: string) => EXPERIENCES.find((e) => e.slug === slug);
export const experienceHref = (e: Experience) => `/experiences/${e.slug}`;
