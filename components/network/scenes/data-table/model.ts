// "Ask the table": a youth league's sign-up table, the filters and sorts
// that answer questions about it, the question cards (each with the one line
// of SQL that asks the same thing), the privacy card and the challenge.
// Pure logic and data, no React. Names are made up, first names only.

export type ColumnId = "name" | "age" | "team" | "signed" | "paid";
export type ColumnType = "text" | "number" | "date" | "yesno";

export interface Column {
  id: ColumnId;
  type: ColumnType;
}

export const COLUMNS: Column[] = [
  { id: "name", type: "text" },
  { id: "age", type: "number" },
  { id: "team", type: "text" },
  { id: "signed", type: "date" },
  { id: "paid", type: "yesno" },
];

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
 * Sorting and filtering
 * ------------------------------------------------------------------------- */

export type SortDir = "asc" | "desc";
export interface Sort {
  col: ColumnId;
  dir: SortDir;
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

export type FilterId = "unpaid" | "age14" | "comets" | "week";

export interface Filter {
  id: FilterId;
  col: ColumnId;
  test: (r: Row) => boolean;
  /** The WHERE clause it stands for. */
  sql: string;
}

export const FILTERS: Filter[] = [
  { id: "unpaid", col: "paid", test: (r) => !r.paid, sql: "paid = false" },
  { id: "age14", col: "age", test: (r) => r.age >= 14, sql: "age >= 14" },
  { id: "comets", col: "team", test: (r) => r.team === "Comets", sql: "team = 'Comets'" },
  { id: "week", col: "signed", test: (r) => r.signed >= WEEK_START, sql: `signed_up >= '${WEEK_START}'` },
];

export type FilterSet = Partial<Record<FilterId, boolean>>;

export function passes(r: Row, filters: FilterSet): boolean {
  return FILTERS.every((f) => !filters[f.id] || f.test(r));
}

export function activeFilters(filters: FilterSet): Filter[] {
  return FILTERS.filter((f) => filters[f.id]);
}

/** The table as shown: every row in sorted order, and which of them pass the filters. */
export function tableView(sort: Sort | null, filters: FilterSet) {
  const ordered = sortRows(ROWS, sort);
  const visible = ordered.filter((r) => passes(r, filters));
  return { ordered, visible };
}

/* ----------------------------------------------------------------------------
 * Question cards
 * ------------------------------------------------------------------------- */

export type QuestionId = "unpaid" | "teams" | "week";

export interface Question {
  id: QuestionId;
  sql: string;
  /** What choosing the card does to the table. */
  sort: Sort;
  filters: FilterSet;
  options: string[];
  answer: number;
}

export const QUESTIONS: Question[] = [
  {
    id: "unpaid",
    sql: "SELECT name, age FROM signups WHERE paid = false ORDER BY age;",
    sort: { col: "age", dir: "asc" },
    filters: { unpaid: true },
    options: ["Kenji", "Maya", "Amara", "Jalen"],
    answer: 0,
  },
  {
    id: "teams",
    sql: "SELECT team, COUNT(*) FROM signups GROUP BY team;",
    sort: { col: "team", dir: "asc" },
    filters: {},
    options: ["Comets 5, Rockets 4, Meteors 3", "Comets 4, Rockets 4, Meteors 4", "Comets 5, Rockets 3, Meteors 4", "Comets 6, Rockets 3, Meteors 3"],
    answer: 0,
  },
  {
    id: "week",
    sql: `SELECT name FROM signups WHERE signed_up >= '${WEEK_START}';`,
    sort: { col: "signed", dir: "asc" },
    filters: { week: true },
    options: ["3", "4", "5", "6"],
    answer: 1,
  },
];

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

/* ----------------------------------------------------------------------------
 * The challenge: answer with sort and filter only
 * ------------------------------------------------------------------------- */

export interface ChallengeQuestion {
  id: string;
  options: string[];
  answer: number;
}

export const CHALLENGE: ChallengeQuestion[] = [
  // Sort by Age, largest first.
  { id: "oldest", options: ["Jalen", "Imani", "Omar", "Deshawn"], answer: 0 },
  // Filter Team: Comets and Paid: no.
  { id: "cometsOwe", options: ["1", "2", "3", "5"], answer: 1 },
  // Sort by Signed up, earliest first.
  { id: "first", options: ["Maya", "Deshawn", "Jalen", "Amara"], answer: 1 },
  // Filter Age 14+.
  { id: "age14", options: ["4", "5", "6", "7"], answer: 1 },
  // Filter Age 14+ and Paid: no.
  { id: "olderOwe", options: ["2", "3", "4", "5"], answer: 1 },
];

/* ----------------------------------------------------------------------------
 * Checks, so the answers above stay true if the rows change
 * ------------------------------------------------------------------------- */

export function teamCounts(): Record<Team, number> {
  const out: Record<Team, number> = { Comets: 0, Rockets: 0, Meteors: 0 };
  for (const r of ROWS) out[r.team] += 1;
  return out;
}
