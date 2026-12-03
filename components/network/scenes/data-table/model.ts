// "Ask the table": a youth league's sign-up table, the questions a learner
// builds about it (columns to show, up to two conditions, a sort and how many
// rows to keep), the same question as a line of SQL, the question cards that
// check a built question by the rows it returns, the privacy card and the
// challenge draw. Pure logic and data, no React. Names are made up, first
// names only.

export type ColumnId = "name" | "age" | "team" | "signed" | "paid";
export type ColumnType = "text" | "number" | "date" | "yesno";

export interface Column {
  id: ColumnId;
  type: ColumnType;
  /** The column's name in the database. */
  sql: string;
}

export const COLUMNS: Column[] = [
  { id: "name", type: "text", sql: "name" },
  { id: "age", type: "number", sql: "age" },
  { id: "team", type: "text", sql: "team" },
  { id: "signed", type: "date", sql: "signed_up" },
  { id: "paid", type: "yesno", sql: "paid" },
];

export function column(id: ColumnId): Column {
  return COLUMNS.find((c) => c.id === id)!;
}

export type Team = "Comets" | "Rockets" | "Meteors";

export interface Row {
  id: string;
  name: string;
  age: number;
  team: Team;
  /** ISO date. */
  signed: string;
  paid: boolean;
}

/** The scene's "today": a Friday. "This week" starts on the Monday before. */
export const TODAY = "2026-03-20";
export const WEEK_START = "2026-03-16";

export const ROWS: Row[] = [
  { id: "r1", name: "Amara", age: 12, team: "Comets", signed: "2026-03-02", paid: true },
  { id: "r2", name: "Deshawn", age: 14, team: "Rockets", signed: "2026-02-23", paid: false },
  { id: "r3", name: "Luis", age: 11, team: "Meteors", signed: "2026-03-17", paid: true },
  { id: "r4", name: "Maya", age: 13, team: "Comets", signed: "2026-02-25", paid: false },
  { id: "r5", name: "Tariq", age: 12, team: "Rockets", signed: "2026-03-18", paid: true },
  { id: "r6", name: "Imani", age: 15, team: "Comets", signed: "2026-03-09", paid: true },
  { id: "r7", name: "Kenji", age: 10, team: "Meteors", signed: "2026-03-19", paid: false },
  { id: "r8", name: "Sofia", age: 14, team: "Comets", signed: "2026-03-04", paid: true },
  { id: "r9", name: "Jalen", age: 16, team: "Rockets", signed: "2026-02-27", paid: false },
  { id: "r10", name: "Nia", age: 13, team: "Meteors", signed: "2026-03-11", paid: true },
  { id: "r11", name: "Omar", age: 15, team: "Comets", signed: "2026-03-16", paid: false },
  { id: "r12", name: "Priya", age: 11, team: "Rockets", signed: "2026-03-06", paid: true },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-03-16" to "Mar 16", without time zones getting involved. */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

/* ----------------------------------------------------------------------------
 * A question: which columns, which rows, what order, how many
 * ------------------------------------------------------------------------- */

export type SortDir = "asc" | "desc";
export interface Sort {
  col: ColumnId;
  dir: SortDir;
}

/** How a condition compares a column with a value. Which ones a column offers depends on its type. */
export type Op = "is" | "isNot" | "atLeast" | "atMost" | "before" | "onOrAfter";

export const OPS_FOR: Record<ColumnType, Op[]> = {
  text: ["is", "isNot"],
  number: ["atLeast", "atMost", "is"],
  date: ["onOrAfter", "before"],
  yesno: ["is"],
};

export interface Condition {
  col: ColumnId;
  op: Op;
  /** Always a string: "14", "Comets", "2026-03-16", "yes" / "no". */
  value: string;
}

export interface Query {
  /** The columns to show, in table order. Never empty. */
  show: ColumnId[];
  /** Zero, one or two conditions. A row has to pass all of them. */
  where: Condition[];
  sort: Sort | null;
  /** Keep only the first N rows (after sorting), or every row. */
  limit: number | null;
}

export const MAX_CONDITIONS = 2;
export const LIMITS = [1, 3, 5];
/** The dates a condition can compare with: the first of March, and the Mondays after it. */
export const DATE_VALUES = ["2026-03-01", "2026-03-09", WEEK_START];

/** A fresh question: just the names, every row. The learner adds the columns a card asks for. */
export const EMPTY_QUERY: Query = { show: ["name"], where: [], sort: null, limit: null };

/** The values a condition on this column can pick from. */
export function valuesFor(col: ColumnId): string[] {
  switch (col) {
    case "name":
      return ROWS.map((r) => r.name).sort((a, b) => a.localeCompare(b));
    case "age": {
      const ages = ROWS.map((r) => r.age);
      const out: string[] = [];
      for (let a = Math.min(...ages); a <= Math.max(...ages); a++) out.push(String(a));
      return out;
    }
    case "team":
      return ["Comets", "Rockets", "Meteors"];
    case "signed":
      return DATE_VALUES;
    case "paid":
      return ["no", "yes"];
  }
}

/** A sensible first condition on a column: its first comparison and a middle-ish value. */
export function conditionOn(col: ColumnId): Condition {
  const values = valuesFor(col);
  const value = col === "age" ? "14" : col === "signed" ? WEEK_START : values[0];
  return { col, op: OPS_FOR[column(col).type][0], value };
}

/** A new condition: on a different column from the one already there, so it narrows the table. */
export function nextCondition(where: Condition[]): Condition {
  const used = new Set(where.map((c) => c.col));
  return conditionOn(used.has("paid") ? "age" : "paid");
}

export function test(r: Row, c: Condition): boolean {
  switch (c.col) {
    case "age": {
      const v = Number(c.value);
      return c.op === "atLeast" ? r.age >= v : c.op === "atMost" ? r.age <= v : r.age === v;
    }
    case "signed":
      return c.op === "before" ? r.signed < c.value : r.signed >= c.value;
    case "paid":
      return r.paid === (c.value === "yes");
    default:
      return c.op === "isNot" ? r[c.col] !== c.value : r[c.col] === c.value;
  }
}

/** Tap a header: sort by it, smallest first. Tap it again: reverse. */
export function nextSort(sort: Sort | null, col: ColumnId): Sort {
  if (sort && sort.col === col) return { col, dir: sort.dir === "asc" ? "desc" : "asc" };
  return { col, dir: "asc" };
}

function compare(a: Row, b: Row, col: ColumnId): number {
  switch (col) {
    case "age":
      return a.age - b.age;
    case "paid":
      // "No" first, so the ones still owing rise to the top.
      return Number(a.paid) - Number(b.paid);
    case "signed":
      return a.signed < b.signed ? -1 : a.signed > b.signed ? 1 : 0;
    default:
      return a[col].localeCompare(b[col]);
  }
}

/** All rows in the sorted order. Ties keep the order they were entered in. */
export function sortRows(rows: Row[], sort: Sort | null): Row[] {
  if (!sort) return rows.slice();
  const sign = sort.dir === "asc" ? 1 : -1;
  return rows
    .map((r, i) => ({ r, i }))
    .sort((x, y) => sign * compare(x.r, y.r, sort.col) || x.i - y.i)
    .map((x) => x.r);
}

export interface QueryResult {
  /** Every row, in the sorted order. */
  ordered: Row[];
  /** The rows that pass every condition, in the sorted order. */
  matched: Row[];
  /** What the query returns: the matched rows, cut to the limit. */
  visible: Row[];
}

export function runQuery(q: Query): QueryResult {
  const ordered = sortRows(ROWS, q.sort);
  const matched = ordered.filter((r) => q.where.every((c) => test(r, c)));
  const visible = q.limit ? matched.slice(0, q.limit) : matched;
  return { ordered, matched, visible };
}

/* ----------------------------------------------------------------------------
 * The query a database would run
 * ------------------------------------------------------------------------- */

const SQL_OPS: Record<Op, string> = { is: "=", isNot: "!=", atLeast: ">=", atMost: "<=", before: "<", onOrAfter: ">=" };

function sqlValue(c: Condition): string {
  switch (column(c.col).type) {
    case "number":
      return c.value;
    case "yesno":
      return c.value === "yes" ? "true" : "false";
    default:
      return `'${c.value}'`;
  }
}

export function sqlOf(q: Query): string {
  const cols = q.show.length === COLUMNS.length ? "*" : COLUMNS.filter((c) => q.show.includes(c.id)).map((c) => c.sql).join(", ");
  const parts = [`SELECT ${cols} FROM signups`];
  if (q.where.length) parts.push(`WHERE ${q.where.map((c) => `${column(c.col).sql} ${SQL_OPS[c.op]} ${sqlValue(c)}`).join(" AND ")}`);
  if (q.sort) parts.push(`ORDER BY ${column(q.sort.col).sql}${q.sort.dir === "desc" ? " DESC" : ""}`);
  if (q.limit) parts.push(`LIMIT ${q.limit}`);
  return `${parts.join(" ")};`;
}

/* ----------------------------------------------------------------------------
 * Question cards: each one is answered by a query that returns exactly its rows
 * ------------------------------------------------------------------------- */

export type CardId =
  | "unpaid"
  | "week"
  | "olderOwe"
  | "youngest"
  | "oldest"
  | "first"
  | "cometsOwe"
  | "meteors"
  | "rocketsPaid"
  | "cometsPaid"
  | "newest"
  | "youngNotComets"
  | "febOwe";

export interface Card {
  id: CardId;
  /** One query that answers it. Any query that returns the same rows, with the same columns, answers it too. */
  answer: Query;
  /** True when the card names an order ("oldest first"), so the rows have to come back in it. */
  ordered: boolean;
}

const q = (show: ColumnId[], where: Condition[] = [], sort: Sort | null = null, limit: number | null = null): Query => ({
  show,
  where,
  sort,
  limit,
});

export const CARDS: Card[] = [
  { id: "unpaid", answer: q(["name"], [{ col: "paid", op: "is", value: "no" }]), ordered: false },
  { id: "week", answer: q(["name", "signed"], [{ col: "signed", op: "onOrAfter", value: WEEK_START }]), ordered: false },
  {
    id: "olderOwe",
    answer: q(["name", "age"], [{ col: "age", op: "atLeast", value: "14" }, { col: "paid", op: "is", value: "no" }], { col: "age", dir: "desc" }),
    ordered: true,
  },
  { id: "youngest", answer: q(["name", "age"], [], { col: "age", dir: "asc" }, 3), ordered: true },
  { id: "oldest", answer: q(["name", "age"], [], { col: "age", dir: "desc" }, 1), ordered: false },
  { id: "first", answer: q(["name", "signed"], [], { col: "signed", dir: "asc" }, 1), ordered: false },
  { id: "cometsOwe", answer: q(["name"], [{ col: "team", op: "is", value: "Comets" }, { col: "paid", op: "is", value: "no" }]), ordered: false },
  { id: "meteors", answer: q(["name", "age"], [{ col: "team", op: "is", value: "Meteors" }], { col: "age", dir: "asc" }), ordered: true },
  { id: "rocketsPaid", answer: q(["name"], [{ col: "team", op: "is", value: "Rockets" }, { col: "paid", op: "is", value: "yes" }]), ordered: false },
  {
    id: "cometsPaid",
    answer: q(["name", "signed"], [{ col: "team", op: "is", value: "Comets" }, { col: "paid", op: "is", value: "yes" }], { col: "signed", dir: "asc" }),
    ordered: true,
  },
  { id: "newest", answer: q(["name", "signed"], [], { col: "signed", dir: "desc" }, 3), ordered: true },
  {
    id: "youngNotComets",
    answer: q(["name", "team"], [{ col: "age", op: "atMost", value: "13" }, { col: "team", op: "isNot", value: "Comets" }]),
    ordered: false,
  },
  {
    id: "febOwe",
    answer: q(["name", "signed"], [{ col: "signed", op: "before", value: "2026-03-01" }, { col: "paid", op: "is", value: "no" }]),
    ordered: false,
  },
];

export function card(id: CardId): Card {
  return CARDS.find((c) => c.id === id)!;
}

/** The cards outside the challenge: two with one condition, one with two and a sort, one with a sort and a limit. */
export const PRACTICE_CARDS: CardId[] = ["unpaid", "week", "olderOwe", "youngest"];

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => b[i] === x);
const ids = (rows: Row[]) => rows.map((r) => r.id);

/** What's wrong with a built question, most useful first, so the nudge points at one part to fix. */
export type Verdict =
  | { ok: true }
  | { ok: false; kind: "missingCols"; cols: ColumnId[] }
  | { ok: false; kind: "extraCols"; cols: ColumnId[] }
  /** A row that belongs in the answer, and the learner's condition that leaves it out. */
  | { ok: false; kind: "missingRow"; row: Row; col: ColumnId }
  /** A row that came back but shouldn't, and the column the card rules it out on. */
  | { ok: false; kind: "extraRow"; row: Row; col: ColumnId }
  /** The right rows in the wrong order (or, with a limit, sorted so the wrong ones come first). */
  | { ok: false; kind: "order"; sort: Sort; limit: number | null }
  | { ok: false; kind: "limit"; limit: number | null }
  | { ok: false; kind: "other" };

export function judge(c: Card, mine: Query): Verdict {
  const want = runQuery(c.answer);
  const got = runQuery(mine);
  const colsOk = sameSet(mine.show, c.answer.show);
  const rowsOk = c.ordered ? sameList(ids(got.visible), ids(want.visible)) : sameSet(ids(got.visible), ids(want.visible));
  if (colsOk && rowsOk) return { ok: true };

  const missingCols = c.answer.show.filter((col) => !mine.show.includes(col));
  if (missingCols.length) return { ok: false, kind: "missingCols", cols: missingCols };
  const extraCols = mine.show.filter((col) => !c.answer.show.includes(col));
  if (extraCols.length) return { ok: false, kind: "extraCols", cols: extraCols };

  // The conditions first, before any limit cuts the list.
  const missing = want.matched.find((r) => !got.matched.some((g) => g.id === r.id));
  if (missing) {
    const cond = mine.where.find((w) => !test(missing, w));
    if (cond) return { ok: false, kind: "missingRow", row: missing, col: cond.col };
  }
  const extra = got.matched.find((r) => !want.matched.some((w) => w.id === r.id));
  if (extra) {
    const cond = c.answer.where.find((w) => !test(extra, w));
    if (cond) return { ok: false, kind: "extraRow", row: extra, col: cond.col };
  }

  // The same rows pass. Now the order, and how many to keep.
  const orderMatters = c.ordered || c.answer.limit !== null;
  if (orderMatters && c.answer.sort && !sameList(ids(got.matched), ids(want.matched))) {
    return { ok: false, kind: "order", sort: c.answer.sort, limit: c.answer.limit };
  }
  if (mine.limit !== c.answer.limit) return { ok: false, kind: "limit", limit: c.answer.limit };
  return { ok: false, kind: "other" };
}

/** Which part of a question the hint fills in next. */
export type HintPart = "show" | "where" | "sort" | "limit";

const sameCondition = (a: Condition | undefined, b: Condition | undefined) =>
  !!a && !!b && a.col === b.col && a.op === b.op && a.value === b.value;

/**
 * The hint: fill in the first part of the learner's question that doesn't
 * match the card's own answer (columns, then one condition, then the sort,
 * then the limit). Returns the new question and the part it filled, or null
 * when every part already matches.
 */
export function hintStep(c: Card, mine: Query): { query: Query; part: HintPart } | null {
  const a = c.answer;
  if (!sameSet(mine.show, a.show)) return { query: { ...mine, show: a.show }, part: "show" };
  // One condition at a time: put in a missing one (over a wrong one, if
  // there is one), or take out a wrong one when nothing is missing.
  const missing = a.where.find((w) => !mine.where.some((m) => sameCondition(m, w)));
  const wrongAt = mine.where.findIndex((m) => !a.where.some((w) => sameCondition(m, w)));
  if (missing) {
    const where = wrongAt >= 0 ? mine.where.map((m, i) => (i === wrongAt ? missing : m)) : [...mine.where, missing];
    return { query: { ...mine, where: where.slice(0, MAX_CONDITIONS) }, part: "where" };
  }
  if (wrongAt >= 0) return { query: { ...mine, where: mine.where.filter((_, i) => i !== wrongAt) }, part: "where" };
  if (mine.sort?.col !== a.sort?.col || mine.sort?.dir !== a.sort?.dir) return { query: { ...mine, sort: a.sort }, part: "sort" };
  if (mine.limit !== a.limit) return { query: { ...mine, limit: a.limit }, part: "limit" };
  return null;
}

/* ----------------------------------------------------------------------------
 * The challenge draw: a different run of cards every round
 * ------------------------------------------------------------------------- */

/** A small seeded random (mulberry32), so a round's cards come from its number, not Math.random. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The deck in three piles, easiest first: one condition, a sort and a limit, two conditions. */
const PILES: CardId[][] = [
  ["unpaid", "week", "meteors"],
  ["youngest", "oldest", "first", "newest"],
  ["olderOwe", "cometsOwe", "rocketsPaid", "cometsPaid", "youngNotComets", "febOwe"],
];

/**
 * Round 1, 2, 3...: one card from each pile, picked by a random seeded with
 * the round number. Never the same three as the round before.
 */
export function drawCards(round: number): CardId[] {
  const pick = (r: number) => {
    const rand = seeded(r * 7919 + 17);
    return PILES.map((pile) => pile[Math.floor(rand() * pile.length)]);
  };
  const these = pick(round);
  if (round > 1 && sameSet(these, pick(round - 1))) return pick(round + 1000);
  return these;
}

/* ----------------------------------------------------------------------------
 * The privacy card
 * ------------------------------------------------------------------------- */

export type RoleId = "coach" | "player" | "everyone";
export type Access = "all" | "own" | "none";

export const ROLES: { id: RoleId; answer: Access }[] = [
  { id: "coach", answer: "all" },
  { id: "player", answer: "own" },
  { id: "everyone", answer: "none" },
];
export const ACCESS: Access[] = ["all", "own", "none"];
