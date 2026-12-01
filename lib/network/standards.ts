// Standards registry for the Learning Network: the outside frameworks a
// chapter objective can point at, as "<framework>:<code>" (for example
// "techplus:2.0"). Used by the content files, the seed, the syllabus loader
// and the smoke test. No server or browser APIs: safe to import anywhere.
//
// REVIEW BEFORE USE IN A GRANT APPLICATION. The names and codes below were
// read from each publisher's own pages on the date shown on the framework.
// Which objective maps to which code is Forever Forward's own judgment. A
// credentialed reviewer (a CTE-credentialed teacher or a curriculum
// specialist) must confirm the mapping before it is put in front of a funder
// or a school district.
//
// Wording rule everywhere this is shown: a course is "aligned to" a
// framework. Never "approved by", "certified by" or "endorsed by". For Tech+:
// a course "introduces" the topics; it does not "prepare you to pass".
//
// Labels are short plain-language summaries, not the publishers' full text.
// Follow sourceUrl for the exact wording.

export type FrameworkId = "techplus" | "cacte" | "cluster" | "iste" | "csta";

export interface StandardCode {
  /** Short plain-language label. */
  label: string;
  /** What kind of entry this is in its framework ("domain", "objective", "pathway", ...). */
  level: string;
  /** The code of the entry this one sits under, when there is one. */
  parent?: string;
  /** Share of the exam, in percent (Tech+ domains only). */
  weight?: number;
  /** Edition, for frameworks registered in more than one (CSTA). */
  edition?: string;
}

export interface StandardsFramework {
  id: FrameworkId;
  /** Full name, as the publisher writes it. */
  name: string;
  /** Short name for tables and tags. */
  short: string;
  publisher: string;
  /** The publisher's own page these names and codes were read from. */
  sourceUrl: string;
  /** Other publisher pages or documents used. */
  moreSources?: string[];
  /** The date the source was checked (YYYY-MM-DD). */
  checked: string;
  /** Anything a reader should know before quoting a code. */
  note?: string;
  codes: Record<string, StandardCode>;
}

export const STANDARDS: Record<FrameworkId, StandardsFramework> = {
  /* ------------------------------------------------------------------------
   * CompTIA Tech+ (FC0-U71). Domains 1.0 to 6.0 with their exam weights, and
   * the objectives under each, from "CompTIA Tech+ FC0-U71 V6 Certification
   * Exam Objectives", document version 4.0. The certification page confirms
   * the six domains and the same weights (it calls the first one "Tech
   * concepts and terminology"; the objectives document says "IT Concepts and
   * Terminology", used here).
   * ---------------------------------------------------------------------- */
  techplus: {
    id: "techplus",
    name: "CompTIA Tech+ (FC0-U71) exam objectives",
    short: "CompTIA Tech+",
    publisher: "CompTIA",
    sourceUrl: "https://www.comptia.org/en-us/certifications/tech/",
    moreSources: [
      // CompTIA's objectives PDF (V6, document version 4.0), on CompTIA's file host.
      "https://lecbyo.files.cmp.optimizely.com/download/1e77e02ebef111efbcf946d2fe8fe33a",
    ],
    checked: "2026-11-30",
    note: "Courses introduce these topics. They are not CompTIA-authorized training and do not promise a passing score.",
    codes: {
      "1.0": { label: "IT Concepts and Terminology", level: "domain", weight: 13 },
      "1.1": { label: "The basics of computing: input, processing, output and storage", level: "objective", parent: "1.0" },
      "1.2": { label: "Number systems: binary, hexadecimal, decimal and octal", level: "objective", parent: "1.0" },
      "1.3": { label: "Units of measure for storage, speed and processing", level: "objective", parent: "1.0" },
      "1.4": { label: "The troubleshooting method", level: "objective", parent: "1.0" },

      "2.0": { label: "Infrastructure", level: "domain", weight: 24 },
      "2.1": { label: "Common computing devices and what they are for", level: "objective", parent: "2.0" },
      "2.2": { label: "What the parts inside a computer do", level: "objective", parent: "2.0" },
      "2.3": { label: "Types of storage", level: "objective", parent: "2.0" },
      "2.4": { label: "Installing and setting up peripherals", level: "objective", parent: "2.0" },
      "2.5": { label: "Ports, plugs and other device connections", level: "objective", parent: "2.0" },
      "2.6": { label: "Virtualization and cloud technologies", level: "objective", parent: "2.0" },
      "2.7": { label: "Types of internet service", level: "objective", parent: "2.0" },
      "2.8": { label: "Basic networking concepts", level: "objective", parent: "2.0" },
      "2.9": { label: "What a small wireless network can do", level: "objective", parent: "2.0" },

      "3.0": { label: "Applications and Software", level: "domain", weight: 18 },
      "3.1": { label: "Parts of an operating system", level: "objective", parent: "3.0" },
      "3.2": { label: "What an operating system is for", level: "objective", parent: "3.0" },
      "3.3": { label: "Kinds of software and when to use them", level: "objective", parent: "3.0" },
      "3.4": { label: "Setting up and using web browser features", level: "objective", parent: "3.0" },
      "3.5": { label: "Common uses of artificial intelligence", level: "objective", parent: "3.0" },

      "4.0": { label: "Software Development Concepts", level: "domain", weight: 13 },
      "4.1": { label: "Categories of programming languages", level: "objective", parent: "4.0" },
      "4.2": { label: "Basic data types", level: "objective", parent: "4.0" },
      "4.3": { label: "Programming concepts: variables, arrays, functions and objects", level: "objective", parent: "4.0" },
      "4.4": { label: "Organizing a program: pseudocode, flowcharts, branching and looping", level: "objective", parent: "4.0" },

      "5.0": { label: "Data and Database Fundamentals", level: "domain", weight: 13 },
      "5.1": { label: "The value of data and information", level: "objective", parent: "5.0" },
      "5.2": { label: "What a database is and what it is for", level: "objective", parent: "5.0" },
      "5.3": { label: "Database structures", level: "objective", parent: "5.0" },
      "5.4": { label: "Backing up data", level: "objective", parent: "5.0" },

      "6.0": { label: "Security", level: "domain", weight: 19 },
      "6.1": { label: "Core security ideas: confidentiality, privacy, and who is allowed to do what", level: "objective", parent: "6.0" },
      "6.2": { label: "Securing devices and safe habits", level: "objective", parent: "6.0" },
      "6.3": { label: "Good password practice", level: "objective", parent: "6.0" },
      "6.4": { label: "Where encryption is used", level: "objective", parent: "6.0" },
      "6.5": { label: "Security settings for a small wireless network", level: "objective", parent: "6.0" },
    },
  },

  /* ------------------------------------------------------------------------
   * California CTE Model Curriculum Standards, Information and Communication
   * Technologies sector. Adopted by the State Board of Education on January
   * 16, 2013. Registered: the eleven anchor standards (1.0 to 11.0), the four
   * pathways (A to D) and each pathway's standards (A1.0 ...). The numbered
   * performance indicators under them (A1.1, 5.11 ...) are not registered.
   * ---------------------------------------------------------------------- */
  cacte: {
    id: "cacte",
    name: "California Career Technical Education Model Curriculum Standards: Information and Communication Technologies",
    short: "California CTE (ICT sector)",
    publisher: "California Department of Education",
    sourceUrl: "https://www.cde.ca.gov/ci/ct/sf/documents/infocomtech.pdf",
    moreSources: ["https://www.cde.ca.gov/ci/ct/sf/ctemcstandards.asp"],
    checked: "2026-11-30",
    note: "Written for grades 7 to 12 CTE programs. Only a credentialed CTE teacher or the district can say a course meets these standards.",
    codes: {
      "1.0": { label: "Academics", level: "anchor standard" },
      "2.0": { label: "Communications", level: "anchor standard" },
      "3.0": { label: "Career Planning and Management", level: "anchor standard" },
      "4.0": { label: "Technology", level: "anchor standard" },
      "5.0": { label: "Problem Solving and Critical Thinking", level: "anchor standard" },
      "6.0": { label: "Health and Safety", level: "anchor standard" },
      "7.0": { label: "Responsibility and Flexibility", level: "anchor standard" },
      "8.0": { label: "Ethics and Legal Responsibilities", level: "anchor standard" },
      "9.0": { label: "Leadership and Teamwork", level: "anchor standard" },
      "10.0": { label: "Technical Knowledge and Skills", level: "anchor standard" },
      "11.0": { label: "Demonstration and Application", level: "anchor standard" },

      A: { label: "Information Support and Services Pathway", level: "pathway" },
      "A1.0": { label: "The role of information and communication technologies in organizations", level: "pathway standard", parent: "A" },
      "A2.0": { label: "Getting, installing and setting up software and systems", level: "pathway standard", parent: "A" },
      "A3.0": { label: "Finding and sending information on a network", level: "pathway standard", parent: "A" },
      "A4.0": { label: "Running and maintaining software and systems", level: "pathway standard", parent: "A" },
      "A5.0": { label: "What it takes to keep network systems secure", level: "pathway standard", parent: "A" },
      "A6.0": { label: "Diagnosing and solving software, hardware, networking and security problems", level: "pathway standard", parent: "A" },
      "A7.0": { label: "Supporting and training the people who use the systems", level: "pathway standard", parent: "A" },
      "A8.0": { label: "Managing technology projects", level: "pathway standard", parent: "A" },

      B: { label: "Networking Pathway", level: "pathway" },
      "B1.0": { label: "Networking principles, technologies, models and protocols", level: "pathway standard", parent: "B" },
      "B2.0": { label: "Network cabling, wireless media and physical layouts", level: "pathway standard", parent: "B" },
      "B3.0": { label: "Installing, setting up and telling apart common network devices", level: "pathway standard", parent: "B" },
      "B4.0": { label: "Network administration and management", level: "pathway standard", parent: "B" },
      "B5.0": { label: "Reading and presenting information in industry-standard diagrams and documents", level: "pathway standard", parent: "B" },
      "B6.0": { label: "Using and assessing network applications and infrastructure", level: "pathway standard", parent: "B" },
      "B7.0": { label: "Working out what network a customer needs", level: "pathway standard", parent: "B" },
      "B8.0": { label: "Threats to a network and ways to reduce them", level: "pathway standard", parent: "B" },

      C: { label: "Software and Systems Development Pathway", level: "pathway" },
      "C1.0": { label: "The systems development process", level: "pathway standard", parent: "C" },
      "C2.0": { label: "Defining and analyzing what a system or program has to do", level: "pathway standard", parent: "C" },
      "C3.0": { label: "Interfaces between people and technology", level: "pathway standard", parent: "C" },
      "C4.0": { label: "Developing software with programming languages", level: "pathway standard", parent: "C" },
      "C5.0": { label: "Testing, debugging and improving software", level: "pathway standard", parent: "C" },
      "C6.0": { label: "Bringing different media into development projects", level: "pathway standard", parent: "C" },
      "C7.0": { label: "Developing web and online projects", level: "pathway standard", parent: "C" },
      "C8.0": { label: "Developing databases", level: "pathway standard", parent: "C" },
      "C9.0": { label: "Developing software for many kinds of devices, including robots", level: "pathway standard", parent: "C" },
      "C10.0": { label: "Developing intelligent computing", level: "pathway standard", parent: "C" },

      D: { label: "Games and Simulation Pathway", level: "pathway" },
      "D1.0": { label: "Game and simulation studies, their effect on society, and the industry and its careers", level: "pathway standard", parent: "D" },
      "D2.0": { label: "Game and simulation analysis, design, documentation and development tools", level: "pathway standard", parent: "D" },
      "D3.0": { label: "Creating a working game or simulation", level: "pathway standard", parent: "D" },
      "D4.0": { label: "Game strategy and rules of play", level: "pathway standard", parent: "D" },
      "D5.0": { label: "Music, sound, art and animation in a game's world", level: "pathway standard", parent: "D" },
      "D6.0": { label: "Event modeling and interface design", level: "pathway standard", parent: "D" },
      "D7.0": { label: "Programming skills for building a game or simulation", level: "pathway standard", parent: "D" },
      "D8.0": { label: "Artificial intelligence techniques used in games", level: "pathway standard", parent: "D" },
    },
  },

  /* ------------------------------------------------------------------------
   * National Career Clusters Framework (modernized, 2024), Digital Technology
   * cluster. Advance CTE publishes names, not codes: the short codes here
   * ("DT", "DT-NSC" ...) are ours. Quote the names in anything public.
   * ---------------------------------------------------------------------- */
  cluster: {
    id: "cluster",
    name: "National Career Clusters Framework: Digital Technology",
    short: "Career Clusters (Digital Technology)",
    publisher: "Advance CTE",
    sourceUrl: "https://careertech.org/career-clusters/digital-technology/",
    checked: "2026-11-30",
    note: "Digital Technology is also one of the framework's cross-cutting clusters. The codes are Forever Forward's shorthand; the framework itself uses names only.",
    codes: {
      DT: { label: "Digital Technology", level: "career cluster" },
      "DT-DSAI": { label: "Data Science & Artificial Intelligence", level: "sub-cluster", parent: "DT" },
      "DT-ITSS": { label: "Information Technology (IT) Support & Services", level: "sub-cluster", parent: "DT" },
      "DT-NSC": { label: "Network Systems & Cybersecurity", level: "sub-cluster", parent: "DT" },
      "DT-SS": { label: "Software Solutions", level: "sub-cluster", parent: "DT" },
      "DT-UVT": { label: "Unmanned Vehicle Technology", level: "sub-cluster", parent: "DT" },
      "DT-WC": { label: "Web & Cloud", level: "sub-cluster", parent: "DT" },
    },
  },

  /* ------------------------------------------------------------------------
   * ISTE Standards for Students: the seven, numbered 1.1 to 1.7 as ISTE now
   * numbers them (section 1 of the ISTE Standards is "Students").
   * ---------------------------------------------------------------------- */
  iste: {
    id: "iste",
    name: "ISTE Standards for Students",
    short: "ISTE Students",
    publisher: "ISTE (International Society for Technology in Education)",
    sourceUrl: "https://iste.org/standards/students",
    checked: "2026-11-30",
    codes: {
      "1.1": { label: "Empowered Learner", level: "standard" },
      "1.2": { label: "Digital Citizen", level: "standard" },
      "1.3": { label: "Knowledge Constructor", level: "standard" },
      "1.4": { label: "Innovative Designer", level: "standard" },
      "1.5": { label: "Computational Thinker", level: "standard" },
      "1.6": { label: "Creative Communicator", level: "standard" },
      "1.7": { label: "Global Collaborator", level: "standard" },
    },
  },

  /* ------------------------------------------------------------------------
   * CSTA computer science standards, high school (grades 9 to 12), by concept
   * area. Two editions are registered, because CSTA published a new one in
   * summer 2026 and anything written before then cites the 2017 one:
   *   - 2026 CSTA PK-12 standards: the "HS" band, five concepts and their
   *     subconcepts. Codes are the front of CSTA's own identifiers
   *     ("HS-SYS-NT-34" sits under "HS-SYS-NT").
   *   - CSTA K-12 standards, revised 2017: levels 3A (grades 9-10) and 3B
   *     (grades 11-12), five concepts. Codes are again the front of CSTA's
   *     identifiers ("3A-NI-04" sits under "3A-NI").
   * Single numbered standards are not registered.
   * ---------------------------------------------------------------------- */
  csta: {
    id: "csta",
    name: "CSTA Computer Science Standards (high school concept areas)",
    short: "CSTA CS Standards",
    publisher: "Computer Science Teachers Association",
    sourceUrl: "https://csteachers.org/pk12standards/",
    moreSources: [
      "https://csteachers.org/wp-content/uploads/2026/07/2026-CSTA-PK%E2%80%9312-Computer-Science-Standards.pdf",
      "https://csteachers.org/wp-content/uploads/2025/03/csta-k-12-computer-science-standards-revised.pdf",
    ],
    checked: "2026-11-30",
    note: "Say which edition a code comes from. Codes starting HS- are the 2026 edition; codes starting 3A- or 3B- are the 2017 edition.",
    codes: {
      // 2026 edition, high school band.
      "HS-ALG": { label: "Algorithms & Design", level: "concept", edition: "2026" },
      "HS-ALG-PS": { label: "Algorithmic Problem Solving", level: "subconcept", parent: "HS-ALG", edition: "2026" },
      "HS-ALG-ML": { label: "Machine Learning", level: "subconcept", parent: "HS-ALG", edition: "2026" },
      "HS-ALG-IM": { label: "Impacts of Algorithms & Design", level: "subconcept", parent: "HS-ALG", edition: "2026" },
      "HS-PRO": { label: "Programming", level: "concept", edition: "2026" },
      "HS-PRO-PD": { label: "Program Development", level: "subconcept", parent: "HS-PRO", edition: "2026" },
      "HS-PRO-VD": { label: "Variables & Data Storage", level: "subconcept", parent: "HS-PRO", edition: "2026" },
      "HS-PRO-RD": { label: "Reading & Documenting", level: "subconcept", parent: "HS-PRO", edition: "2026" },
      "HS-PRO-TR": { label: "Testing & Refining", level: "subconcept", parent: "HS-PRO", edition: "2026" },
      "HS-DAT": { label: "Data & Analysis", level: "concept", edition: "2026" },
      "HS-DAT-DC": { label: "Data Collection & Preparation", level: "subconcept", parent: "HS-DAT", edition: "2026" },
      "HS-DAT-DI": { label: "Data Investigation", level: "subconcept", parent: "HS-DAT", edition: "2026" },
      "HS-DAT-IM": { label: "Impacts of Data Science", level: "subconcept", parent: "HS-DAT", edition: "2026" },
      "HS-SYS": { label: "Systems & Security", level: "concept", edition: "2026" },
      "HS-SYS-HW": { label: "Hardware & Software", level: "subconcept", parent: "HS-SYS", edition: "2026" },
      "HS-SYS-SE": { label: "Security", level: "subconcept", parent: "HS-SYS", edition: "2026" },
      "HS-SYS-NT": { label: "Networks", level: "subconcept", parent: "HS-SYS", edition: "2026" },
      "HS-SYS-IM": { label: "Impacts of Computing Systems", level: "subconcept", parent: "HS-SYS", edition: "2026" },
      "HS-SOC": { label: "Computing & Society", level: "concept", edition: "2026" },
      "HS-SOC-HI": { label: "History of Computing", level: "subconcept", parent: "HS-SOC", edition: "2026" },
      "HS-SOC-ET": { label: "Emerging Technologies", level: "subconcept", parent: "HS-SOC", edition: "2026" },
      "HS-SOC-HU": { label: "Humans & Computing", level: "subconcept", parent: "HS-SOC", edition: "2026" },
      "HS-SOC-CE": { label: "Career Exploration", level: "subconcept", parent: "HS-SOC", edition: "2026" },

      // 2017 edition. Level 3A is grades 9-10, level 3B is grades 11-12.
      "3A-CS": { label: "Computing Systems (grades 9-10)", level: "concept", edition: "2017" },
      "3A-NI": { label: "Networks and the Internet (grades 9-10)", level: "concept", edition: "2017" },
      "3A-DA": { label: "Data and Analysis (grades 9-10)", level: "concept", edition: "2017" },
      "3A-AP": { label: "Algorithms and Programming (grades 9-10)", level: "concept", edition: "2017" },
      "3A-IC": { label: "Impacts of Computing (grades 9-10)", level: "concept", edition: "2017" },
      "3B-CS": { label: "Computing Systems (grades 11-12)", level: "concept", edition: "2017" },
      "3B-NI": { label: "Networks and the Internet (grades 11-12)", level: "concept", edition: "2017" },
      "3B-DA": { label: "Data and Analysis (grades 11-12)", level: "concept", edition: "2017" },
      "3B-AP": { label: "Algorithms and Programming (grades 11-12)", level: "concept", edition: "2017" },
      "3B-IC": { label: "Impacts of Computing (grades 11-12)", level: "concept", edition: "2017" },
    },
  },
};

export const FRAMEWORK_IDS = Object.keys(STANDARDS) as FrameworkId[];

/** A standards code with everything a page needs to show it. */
export interface ResolvedStandard {
  /** The full code as written on the objective, e.g. "techplus:2.0". */
  code: string;
  /** Framework id, e.g. "techplus". Empty when the code has no framework part. */
  framework: string;
  /** Short framework name for display, or the id when the framework isn't registered. */
  frameworkName: string;
  /** Plain label, or the code itself when it isn't registered. */
  label: string;
  /** False when the framework or the code isn't in the registry. */
  known: boolean;
}

export function isFrameworkId(id: string): id is FrameworkId {
  return Object.prototype.hasOwnProperty.call(STANDARDS, id);
}

/** Splits "techplus:2.0" into its framework and code. Null when it isn't in that shape. */
export function parseStandard(code: string): { framework: string; code: string } | null {
  if (typeof code !== "string") return null;
  const at = code.indexOf(":");
  if (at <= 0 || at === code.length - 1) return null;
  return { framework: code.slice(0, at).trim().toLowerCase(), code: code.slice(at + 1).trim() };
}

function lookup(code: string): { framework: StandardsFramework; entry: StandardCode } | null {
  const parts = parseStandard(code);
  if (!parts || !isFrameworkId(parts.framework)) return null;
  const framework = STANDARDS[parts.framework];
  if (!Object.prototype.hasOwnProperty.call(framework.codes, parts.code)) return null;
  return { framework, entry: framework.codes[parts.code] };
}

/** True when "<framework>:<code>" is a framework and a code in the registry. */
export function isKnownStandard(code: string): boolean {
  return lookup(code) !== null;
}

/** The plain label for "<framework>:<code>". An unknown code comes back as it was written. */
export function standardLabel(code: string): string {
  return lookup(code)?.entry.label ?? code;
}

/** The short name of a framework ("CompTIA Tech+"), or the id when it isn't registered. */
export function frameworkLabel(id: string): string {
  return isFrameworkId(id) ? STANDARDS[id].short : id;
}

export function resolveStandard(code: string): ResolvedStandard {
  const parts = parseStandard(code);
  const hit = lookup(code);
  return {
    code,
    framework: parts?.framework ?? "",
    frameworkName: parts ? frameworkLabel(parts.framework) : "",
    label: hit?.entry.label ?? code,
    known: hit !== null,
  };
}
