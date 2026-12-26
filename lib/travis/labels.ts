const PROGRAMS: Record<string, string> = {
  father_forward: "Father Forward",
  tech_ready_youth: "Tech Ready Youth",
  making_moments: "Making Moments",
  from_script_to_screen: "From Script to Screen",
  stories_from_my_future: "Stories from My Future",
  lula: "Lula",
};
export const getProgramLabel = (program: string) => PROGRAMS[program] ?? program;

export const LA = "America/Los_Angeles";

/** "Tue, Dec 29, 2:00 PM" in Los Angeles. */
export function whenLA(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { timeZone: LA, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
export function dayLA(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: LA, month: "short", day: "numeric", year: "numeric" });
}
