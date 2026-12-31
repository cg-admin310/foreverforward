// Getting everybody to work without the bus. The numbers in the puzzle are
// made up; the history between rounds is not (sources are in wonder.ts).

export const SEATS = 5;
/** Trips one car can make before work, by how far away the stop is. */
export const STOPS = [
  { miles: 2, trips: 3 },
  { miles: 4, trips: 2 },
  { miles: 8, trips: 1 },
] as const;
export interface Morning {
  day: string;
  line: string;
  cars: number;
  people: [number, number, number];
  after: string;
}
export const MORNINGS: Morning[] = [
  { day: "Day 1", line: "Nobody's sure this will work. You have 11 cars and 100 people to get to work.", cars: 11, people: [30, 40, 30], after: "The real first day, about 90% of Montgomery's Black residents stayed off the buses." },
  { day: "Day 60", line: "The city punishes cab drivers for helping. You're down to 8 cars.", cars: 8, people: [30, 30, 25], after: "The bus company was losing 30,000 to 40,000 fares every day. People still didn't get back on." },
  { day: "Day 200", line: "Neighbors lend their cars and churches send station wagons. You have 15, and more people are counting on you.", cars: 15, people: [35, 60, 40], after: "The real one had 200 to 300 cars and about 100 pickup spots, and people ran it themselves. Meanwhile, Claudette Colvin and three other women had taken the city to court." },
];
export const carried = (stop: number, cars: number) => cars * SEATS * STOPS[stop].trips;
/** Two miles is a walk. Anybody farther needs a ride. */
export const waiting = (m: Morning, cars: number[]) => m.people.map((n, i) => Math.max(0, n - carried(i, cars[i])));
export const allThere = (m: Morning, cars: number[]) => waiting(m, cars).every((n, i) => i === 0 || n === 0);
