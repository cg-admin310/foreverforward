// A pretend penny bank for ten years. Lend too little and nobody gets a house.
// Lend too much and one bad year closes the doors.

export interface BankYear {
  year: number;
  savings: number;
  lent: number;
  homes: number;
  /** What people came to take out in the bad year. */
  asked?: number;
}
export const HOUSE = 1000;
export const START_SAVINGS = 8000;
export const SCARE_YEAR = 7;
export const SCARE = 0.35;
export const HOME_GOAL = 30;

/** `share` is how much of the savings gets lent out, 0 to 1. */
export function runBank(share: number): { years: BankYear[]; open: boolean; homes: number } {
  let savings = START_SAVINGS;
  let owed = 0;
  let homes = 0;
  const years: BankYear[] = [];
  for (let year = 1; year <= 10; year++) {
    // Families pay back a tenth of what they owe each year, and that gets lent again.
    owed *= 0.9;
    const more = Math.max(0, Math.floor((savings * share - owed) / HOUSE));
    owed += more * HOUSE;
    homes += more;
    if (year === SCARE_YEAR) {
      const asked = savings * SCARE;
      years.push({ year, savings, lent: owed, homes, asked });
      if (savings - owed < asked) return { years, open: false, homes };
      savings -= asked;
    } else years.push({ year, savings, lent: owed, homes });
    // Loans earn interest, and neighbors with homes bring in more savers.
    savings *= 1.12 + 0.2 * share;
  }
  return { years, open: true, homes };
}
