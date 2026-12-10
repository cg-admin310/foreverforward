// Every learner-facing word in "Ask the table", grouped by where it shows up.
// Plain and short, so it can be translated later. The rows, the SQL and the
// right answers are data and live in model.ts.

import {
  COLUMNS,
  shortDate,
  WEEK_START,
  type Access,
  type CardId,
  type ColumnId,
  type ColumnType,
  type Condition,
  type HintPart,
  type Op,
  type Query,
  type RoleId,
  type Sort,
  type SortDir,
  type Verdict,
} from "./model";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
/** "A", "A and B", "A, B and C". */
const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const COLUMN_NAMES = {
  name: "Name",
  age: "Age",
  team: "Team",
  signed: "Signed up",
  paid: "Paid",
} satisfies Record<ColumnId, string>;

/** Each column in the middle of a sentence: "Show name and sign-up date". */
const COLUMN_WORDS = {
  name: "name",
  age: "age",
  team: "team",
  signed: "sign-up date",
  paid: "whether they've paid",
} satisfies Record<ColumnId, string>;

/** Each sort, in words that fit the column. */
const ORDER_WORDS = {
  name: { asc: "A to Z by name", desc: "Z to A by name" },
  age: { asc: "youngest first", desc: "oldest first" },
  team: { asc: "by team, A to Z", desc: "by team, Z to A" },
  signed: { asc: "earliest sign-up first", desc: "newest sign-up first" },
  paid: { asc: "unpaid first", desc: "paid first" },
} satisfies Record<ColumnId, Record<SortDir, string>>;

const OP_WORDS = {
  is: "is",
  isNot: "is not",
  atLeast: "at least",
  atMost: "at most",
  before: "before",
  onOrAfter: "on or after",
} satisfies Record<Op, string>;

/** A value as the learner picks it: "Mar 16 (this Monday)", "no", "14". */
function valueLabel(col: ColumnId, value: string): string {
  if (col === "signed") return value === WEEK_START ? `${shortDate(value)} (this Monday)` : shortDate(value);
  return value;
}

/** A condition inside the question, sorted into words that sit after "players" and words that sit after "who". */
function conditionWords(c: Condition): { after?: string; who?: string } {
  switch (c.col) {
    case "age":
      return { after: c.op === "atLeast" ? `${c.value} or older` : c.op === "atMost" ? `${c.value} or younger` : `aged ${c.value}` };
    case "name":
      return { after: c.op === "isNot" ? `not named ${c.value}` : `named ${c.value}` };
    case "team":
      return { after: c.op === "isNot" ? `not on the ${c.value}` : `on the ${c.value}` };
    case "signed":
      return { who: `signed up ${c.op === "before" ? "before" : "on or after"} ${shortDate(c.value)}` };
    case "paid":
      return { who: c.value === "yes" ? "have paid" : "haven't paid" };
  }
}

/** The whole question in plain English: "Show name and age for players 14 or older who haven't paid, oldest first." */
function sentence(q: Query): string {
  const cols =
    q.show.length === COLUMNS.length
      ? "every column"
      : list(COLUMNS.filter((c) => q.show.includes(c.id)).map((c) => COLUMN_WORDS[c.id]));
  const words = q.where.map(conditionWords);
  const after = words.flatMap((w) => (w.after ? [w.after] : []));
  const who = words.flatMap((w) => (w.who ? [w.who] : []));
  const subject = q.where.length === 0 ? "every player" : `players${after.length ? ` ${after.join(" and ")}` : ""}${who.length ? ` who ${who.join(" and ")}` : ""}`;
  const order = q.sort ? `, ${ORDER_WORDS[q.sort.col][q.sort.dir]}` : "";
  const limit = q.limit ? (q.limit === 1 ? ", just the first one" : `, just the first ${q.limit}`) + (q.sort ? "" : " in the list") : "";
  return `Show ${cols} for ${subject}${order}${limit}.`;
}

const sortPhrase = (s: Sort) => `sort by ${COLUMN_NAMES[s.col]}, ${ORDER_WORDS[s.col][s.dir]}`;

/** A condition in short words, for a hint: "Paid is no", "Age at least 14". */
export function conditionPhrase(c: Condition): string {
  return `${COLUMN_NAMES[c.col]} ${OP_WORDS[c.op]} ${valueLabel(c.col, c.value)}`;
}

/** Column names for a hint: "Name and Age". */
export function columnList(cols: ColumnId[]): string {
  return list(cols.map((c) => COLUMN_NAMES[c]));
}

export const COPY = {
  why: "Get an answer out of a spreadsheet instead of scrolling through it.",
  takeaway: "Sort or filter one real list you already have.",

  /** The next thing to do, in one short line above the stage. */
  prompts: {
    pickCard: "Pick a question card.",
    build: "Build the question that answers the card, then check it.",
    privacy: "Choose what each person should see, then check.",
    oldWay: "Read the old notes, then close the drawer.",
    done: "Card done. Pick another card.",
    proveCard: "Answer this card. No help this time.",
    provePrivacy: "One more: who should see the Paid column?",
    challenge: "Start the clock when you're ready.",
    challengeRun: "Build the question for the card, then check it.",
  },

  title: {
    explore: "Ask the table",
    challenge: "Answer the table",
  },

  table: {
    name: "Spring league sign-ups",
    today: "Today: Fri, Mar 20",
    todayLong: "Today is Friday, March 20.",
    showing: (n: number, total: number) => `Showing ${n} of ${total}`,
    yes: "Yes",
    no: "No",
    none: "No rows match your question.",
    query: "The query",
  },

  columns: COLUMN_NAMES,

  types: {
    text: "Text",
    number: "Number",
    date: "Date",
    yesno: "Yes/no",
  } satisfies Record<ColumnType, string>,

  orderWords: ORDER_WORDS,

  /** The question builder in the side panel. */
  builder: {
    heading: "Your question",
    show: "Show",
    where: "Where",
    sort: "Sort",
    keep: "Keep",
    showHelp: "Tick the columns the answer needs.",
    noConditions: "No conditions yet: every row comes back.",
    and: "and",
    addCondition: "Add a condition",
    removeCondition: (n: number) => `Remove condition ${n}`,
    conditionLabel: (n: number) => `Condition ${n}`,
    columnLabel: (n: number) => `Condition ${n}: column`,
    opLabel: (n: number) => `Condition ${n}: comparison`,
    valueLabel: (n: number) => `Condition ${n}: value`,
    ops: OP_WORDS,
    value: valueLabel,
    noSort: "No sort",
    sortOption: (col: ColumnId, dir: SortDir) => `${COLUMN_NAMES[col]}, ${ORDER_WORDS[col][dir]}`,
    everyRow: "Every row",
    firstN: (n: number) => (n === 1 ? "Just the first one" : `The first ${n}`),
    predictFirst: "Make your guess first: will a second rule show more rows, or fewer?",
    inWords: "In plain English",
    inSql: "As a database query",
    sentence,
  },

  toolbar: {
    clear: "Start over",
    oldWay: "The old way",
    closeOldWay: "Close the drawer",
  },

  tasks: {
    one: "Answer a card with a one-condition question",
    two: 'Answer "14 or older still owe": two conditions and a sort',
    privacy: "Get who sees the Paid column right",
  },

  /** What each finished task proved, quoting the question the learner built and the rows it returned. */
  proofs: {
    one: (built: string, card: string, names: string[]) =>
      `You built "${built.replace(/\.$/, "")}", one condition, and it returned exactly the answer to "${card}": ${list(names)}.`,
    two: (built: string, card: string, names: string[]) =>
      `You built "${built.replace(/\.$/, "")}", two conditions and a sort, and it answered "${card}" with exactly ${list(names)}.`,
    privacy: (checks: number) =>
      `You set the Paid column so the coach sees every row, a family sees only their own, and nobody else sees it, ${
        checks === 1 ? "right on your first check" : `after ${checks} checks`
      }.`,
    proved: (line: string) => `You proved it straight away: ${line.charAt(0).toLowerCase()}${line.slice(1)}`,
    provedOne: (built: string, card: string) =>
      `You built "${built.replace(/\.$/, "")}" with no help, and its conditions answered "${card}" exactly.`,
  },

  /** The guess before a second condition goes on. */
  predict: {
    question: 'A condition is a rule every row must pass, like "age at least 14". Add a second rule: will the table show more rows, or fewer?',
    options: [
      { id: "more", label: "More rows" },
      { id: "fewer", label: "Fewer rows" },
      { id: "same", label: "The same rows" },
    ] as { id: string; label: string }[],
    answer: "fewer",
    explain:
      "A row has to pass every condition, so a second one can only hide rows, never bring them back. That's what AND means in a query.",
  },

  panel: {
    introTitle: "Ask the table your own question",
    intro: "Each row is one player; each column is one fact, with a type: text, number, date or yes/no. Pick a question card, then build the question: columns to show, conditions, a sort. The table answers as you go.",
    introTypes: "The comparisons depend on the column's type: a number can be at least or at most, a date before or after. That's why the Age column can't hold the word \"twelve\".",
    cardsHeading: "Question cards",
    cardsHelp: "Pick a card. The question builder opens with it.",
    back: "All question cards",
    cardKicker: "Question card",
    check: "Check my question",
    doneMark: "(done)",
    right: "Right. Your question returns exactly those rows.",
  },

  /** What a wrong check says: one part to fix, named. */
  nudge: (v: Exclude<Verdict, { ok: true }>): string => {
    switch (v.kind) {
      case "missingCols":
        return `The card asks for ${list(v.cols.map((c) => COLUMN_WORDS[c]))}. Tick ${plural(v.cols.length, "it", "them")} under Show.`;
      case "extraCols":
        return `The card doesn't need ${list(v.cols.map((c) => COLUMN_WORDS[c]))}. Untick ${plural(v.cols.length, "it", "them")} under Show: ask only for what you need.`;
      case "missingRow":
        return `${v.row.name} belongs in the answer, but your ${COLUMN_NAMES[v.col]} condition leaves them out. Look at ${v.row.name}'s row, then change or remove that condition.`;
      case "extraRow":
        return `${v.row.name} came back, but shouldn't have. Look at ${v.row.name}'s ${COLUMN_NAMES[v.col]} column: what does the card say about it?`;
      case "order":
        return v.limit
          ? `The right rows pass, but the wrong ones end up on top. ${sortPhrase(v.sort).replace(/^s/, "S")}, then keep just the first ${v.limit === 1 ? "one" : v.limit}.`
          : `The right rows, in the wrong order. The card wants them ${ORDER_WORDS[v.sort.col][v.sort.dir]}: set the sort.`;
      case "limit":
        return v.limit === null
          ? `The card wants all of them. Set Keep to "Every row".`
          : `Right rows, right order. The card asks for just ${v.limit === 1 ? "one" : v.limit}: set Keep to match.`;
      case "other":
        return "Not quite. Read the card again and compare it with your question, one part at a time.";
    }
  },

  /** The question cards. `why` is shown after a right check outside the challenge. */
  cards: {
    unpaid: {
      ask: "Who still owes for the season? Show just their names.",
      why: "One condition did it: paid is no. In the query that's WHERE paid = false.",
    },
    week: {
      ask: "Who signed up this week? Show their names and the day they signed up.",
      why: "This week started on Monday, March 16, so the condition is signed up on or after Mar 16.",
    },
    olderOwe: {
      ask: "Which players 14 or older still owe? Show name and age, oldest first.",
      why: "Two conditions joined by AND, so a row has to pass both, and a sort. A database reads it exactly the same way.",
    },
    youngest: {
      ask: "Who are the three youngest players? Show name and age, youngest first.",
      why: "No condition at all: sort by age, youngest first, and keep the first three. That's ORDER BY and LIMIT.",
    },
    oldest: { ask: "Who is the oldest player? Show their name and age.", why: "" },
    first: { ask: "Who signed up first? Show their name and the day they signed up.", why: "" },
    cometsOwe: { ask: "Which Comets still owe? Show just their names.", why: "" },
    meteors: { ask: "Who plays for the Meteors? Show name and age, youngest first.", why: "" },
    rocketsPaid: { ask: "Which Rockets have paid? Show just their names.", why: "" },
    cometsPaid: { ask: "Which Comets have paid? Show name and sign-up date, earliest sign-up first.", why: "" },
    newest: { ask: "Who are the three newest sign-ups? Show name and sign-up date, newest first.", why: "" },
    youngNotComets: { ask: "Which players 13 or younger aren't on the Comets? Show name and team.", why: "" },
    febOwe: { ask: "Who signed up before March 1 and still owes? Show name and sign-up date.", why: "" },
  } satisfies Record<CardId, { ask: string; why: string }>,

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
    changeFirst: "Change a wrong choice first",
    wait: (s: number) => `Read the notes: ${s}s`,
    wrongWhy: (role: string, why: string) => `${role}: ${why}`,
    hint: "Ask who needs the money details to do their job, and whose business it is.",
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
      "A question is one line, not a read through the whole drawer.",
    ],
    winsHeading: "Why the table wins",
  },

  stage: {
    label: (n: number, sql: string) => `A community center sign-up desk with a wall screen showing a table of ${n} rows for the query ${sql}, and a filing cabinet to the side.`,
    sortBy: (col: string) => `Sort by ${col}`,
    tapToSort: "Tap a column name to sort",
    oneRow: "One row, one player",
    cabinet: "The old way",
    cabinetOpen: "Tap to close",
  },

  flat: {
    sortButton: (col: string, type: string, state: string) => `${col}, ${type}. ${state}`,
    notSorted: "Not sorted. Press to sort.",
    sortedState: (words: string) => `Sorted ${words}. Press to reverse.`,
  },

  hints: {
    pickCard: "Start with the glowing card. Its builder opens below it.",
    show: (cols: string) => `Under Show, tick ${cols}, and only those.`,
    where: (words: string) => `The card needs a condition: ${words}.`,
    whereOff: "One of your conditions isn't in the card. Remove it.",
    sort: (words: string) => `Set Sort to ${words}.`,
    sortOff: "The card doesn't ask for an order. Set Sort to No sort.",
    limit: (words: string) => `Set Keep to ${words}.`,
    ready: "Every part matches the card. Check it.",
  },

  challenge: {
    title: "Answer the table",
    rules: "Three question cards, drawn fresh each round. Build the question that answers each one, then check it. A check that comes back wrong is a wrong move.",
    of: (n: number, total: number) => `Card ${n} of ${total}`,
    hint: "Fill in one part",
    hinted: (part: HintPart) =>
      ({
        show: "Hint: Show now has the columns the card needs.",
        where: "Hint: one condition is now the one the card needs.",
        sort: "Hint: the sort is now the one the card needs.",
        limit: "Hint: Keep is now set to what the card needs.",
      })[part],
    hintNothing: "Every part already matches the card. Check it.",
    next: "Right. On to the next card.",
    won: (built: string[]) =>
      `You built ${built.length} questions: ${built.map((b) => `"${b.replace(/\.$/, "")}"`).join(", ")}. Each one is a line of SQL a database could run on a million rows.`,
    failed:
      "Build one part at a time and watch the table: tick the columns, add the condition the card names, then the sort. After a wrong check, the note says which part to fix.",
  },
} as const;

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Asked a database my own questions",
};
