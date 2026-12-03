// Every learner-facing word in "Ask the table", grouped by where it shows up.
// Plain and short, so it can be translated later. The rows, the SQL and the
// right answers are data and live in model.ts.

import type { Access, ColumnId, ColumnType, FilterId, QuestionId, RoleId, SortDir } from "./model";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
/** "A", "A and B", "A, B and C". */
const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export const COPY = {
  title: {
    explore: "Ask the table",
    challenge: "Answer the table",
  },

  table: {
    name: "Spring league sign-ups",
    today: "Today: Fri, Mar 20",
    todayLong: "Today is Friday, March 20.",
    showing: (n: number, total: number) => `Showing ${n} of ${total}`,
    filter: "Filter",
    yes: "Yes",
    no: "No",
    none: "No rows match every filter.",
  },

  columns: {
    name: "Name",
    age: "Age",
    team: "Team",
    signed: "Signed up",
    paid: "Paid",
  } satisfies Record<ColumnId, string>,

  types: {
    text: "Text",
    number: "Number",
    date: "Date",
    yesno: "Yes/no",
  } satisfies Record<ColumnType, string>,

  filters: {
    unpaid: "Paid: no",
    age14: "Age 14+",
    comets: "Team: Comets",
    week: "Signed up this week",
  } satisfies Record<FilterId, string>,

  sortWords: {
    number: { asc: "smallest first", desc: "largest first" },
    date: { asc: "earliest first", desc: "latest first" },
    text: { asc: "A to Z", desc: "Z to A" },
    yesno: { asc: "no first", desc: "yes first" },
  } satisfies Record<ColumnType, Record<SortDir, string>>,

  toolbar: {
    clear: "Clear sort and filters",
    oldWay: "The old way",
    closeOldWay: "Close the drawer",
  },

  tasks: {
    filter: "Stack two filters and see who's left",
    query: "Answer a question card right",
    privacy: "Get who sees the Paid column right",
  },

  /** What each finished task proved, with the real rows and answers from the run. */
  proofs: {
    filter: (filters: string[], total: number, names: string[]) =>
      `You stacked ${list(filters)}, and ${total} rows came down to ${names.length}${
        names.length > 0 && names.length <= 4 ? `: ${list(names)}` : ""
      }.`,
    query: (card: string, answer: string) => `You asked "${card}" and read the answer off the table: ${answer}.`,
    privacy: (checks: number) =>
      `You set the Paid column so the coach sees every row, a family sees only their own, and nobody else sees it, ${
        checks === 1 ? "right on your first check" : `after ${checks} checks`
      }.`,
  },

  /** The guess before a second filter goes on. */
  predict: {
    question: "With one filter on, add a second. Will the table show more rows, or fewer?",
    options: [
      { id: "more", label: "More rows" },
      { id: "fewer", label: "Fewer rows" },
      { id: "same", label: "The same rows" },
    ] as { id: string; label: string }[],
    answer: "fewer",
    explain:
      "A row has to pass every filter that's on, so adding one can only hide rows, never bring them back. That's what \"filters add up\" means.",
  },

  panel: {
    introTitle: "Data as a table",
    intro: "Each row is one thing: one player. Each column is one fact about every player, and every column has a type: text, number, date or yes/no.",
    introHow3d: "Tap a column header on the screen to sort by it, and again to reverse it. Tap the filter chips to hide rows that don't match. Chips add up.",
    introHowFlat: "Use the column headers to sort, and the filter buttons to hide rows that don't match. Filters add up.",
    sorted: (col: string, words: string) => `Sorted by ${col}, ${words}.`,
    filtered: (names: string, n: number, total: number) => `Filters: ${names}. Showing ${n} of ${total}.`,
    neither: "Sorting puts rows in order. Filtering hides the rows that don't match. Neither one changes the data.",
    typesMatter: "Types matter: a computer can sort real numbers and dates. Type \"twelve\" into the Age column and sorting breaks.",
    cardsHeading: "Question cards",
    cardsHelp: "Pick a question. You'll see it as a query, the precise way you'd ask a database.",
    back: "All question cards",
    sqlHeading: "The same question in SQL",
    applied: "The query has been run on the table. Check the answer there.",
    doneMark: "(done)",
    right: "Right.",
    wrong: "Not quite. Look at the table again.",
  },

  questions: {
    unpaid: {
      card: "Who hasn't paid yet, youngest first?",
      check: "Who's at the top of the list?",
      why: "Kenji is 10, the youngest of the five who still owe. WHERE paid = false is the filter, and ORDER BY age is the sort.",
    },
    teams: {
      card: "How many are on each team?",
      check: "Count the rows on each team. Which is right?",
      why: "Sorted by team, each team's rows sit together, so they're easy to count. In SQL, GROUP BY team and COUNT(*) do the counting for you.",
    },
    week: {
      card: "Who signed up this week?",
      check: "How many signed up this week?",
      why: "Four: Omar, Luis, Tariq and Kenji. The week started on Monday, March 16, so the query keeps every date from then on.",
    },
  } satisfies Record<QuestionId, { card: string; check: string; why: string }>,

  privacy: {
    card: "Who should be able to see the Paid column?",
    intro: "This table holds children's names and ages, and who owes money. Choose what each person should see.",
    roles: {
      coach: "The coach",
      player: "A player and their family",
      everyone: "Everyone who uses the app",
    } satisfies Record<RoleId, string>,
    access: {
      all: "Every row",
      own: "Only their own row",
      none: "None of it",
    } satisfies Record<Access, string>,
    why: {
      coach: "The coach sees every row, so they can follow up with families who still owe.",
      player: "A family sees only their own child's row. Who owes money is nobody else's business.",
      everyone: "Nobody else sees it. Money and children's details are never public.",
    } satisfies Record<RoleId, string>,
    check: "Check my choices",
    allRight: "That's how permissions work: rules for who can see or change what. Keep a backup somewhere else too, so a lost laptop isn't the end of the roster.",
    someWrong: (n: number) => `${n} ${plural(n, "choice isn't", "choices aren't")} right yet. Read the notes and try again.`,
    group: (role: string) => `What should ${role.toLowerCase()} see?`,
  },

  oldWay: {
    title: "The old way: notes in a drawer",
    notes: [
      "Maya - 13 - joined Feb, still owes??",
      "Deshawn (Rockets) paid? ask his mom",
      "Kenji, ten, Meteors. New this wk",
      "Imani 15 / Comets / PAID",
      "Jalen sixteen. Owes $",
      "Luis signed up Tues",
    ],
    why: "Easy for a person to read, hard for a computer to search. To answer \"Who hasn't paid?\" you'd read every note, and some don't even say.",
    wins: [
      "Every row has the same facts, in the same columns.",
      "Each column has one type, so ages sort as numbers and dates as dates. \"ten\" and \"sixteen\" can't.",
      "A question takes one tap or one query, not a read through the whole drawer.",
    ],
    winsHeading: "Why the table wins",
  },

  stage: {
    label: (n: number) => `A community center sign-up desk with a wall screen showing a table of ${n} rows, and a filing cabinet to the side.`,
    sortBy: (col: string) => `Sort by ${col}`,
    oneRow: "One row, one player",
    cabinet: "The old way",
    cabinetOpen: "Tap to close",
  },

  flat: {
    sortButton: (col: string, type: string, state: string) => `${col}, ${type}. ${state}`,
    notSorted: "Not sorted. Press to sort.",
    sortedState: (words: string) => `Sorted ${words}. Press to reverse.`,
    filtersLabel: "Filters",
    predictFirst: "To add a second filter, make your prediction first.",
  },

  challenge: {
    readyTitle: "Challenge: answer the table",
    readyIntro: (seconds: number) => `Five questions about the sign-ups. No SQL this time: sort and filter the table yourself, then pick the answer. You have ${seconds} seconds.`,
    readyRules: (penalty: number) => `Each wrong answer costs ${penalty} seconds.`,
    start: "Start the clock",
    of: (n: number, total: number) => `Question ${n} of ${total}`,
    left: (s: number) => `${s}s left`,
    wrong: "Not that one. Sort or filter to check.",
    penalty: (s: number, n: number) => `+${s}s for ${n} wrong ${plural(n, "answer", "answers")}`,
    questions: {
      oldest: "Who is the oldest player?",
      cometsOwe: "How many Comets haven't paid?",
      first: "Who signed up first?",
      age14: "How many players are 14 or older?",
      olderOwe: "How many players 14 or older haven't paid?",
    } as Record<string, string>,
    wonTitle: (s: number) => `Five answers in ${s} seconds`,
    wonPenalty: (s: number, n: number) => `That includes ${s} seconds for ${n} wrong ${plural(n, "answer", "answers")}.`,
    wonWhy: "Every answer came from sorting and filtering. A query does the same thing, written down precisely, so a database can do it for millions of rows.",
    again: "Run it again",
    lostTitle: "Out of time",
    lostWhy: "Before you answer, set up the table so the answer is on top or easy to count. That's faster than reading every row.",
    tryAgain: "Try again",
  },
} as const;
