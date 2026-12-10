"use client";

import Link from "next/link";
import { SCENES, SceneHost } from "@/components/network/scenes";
import { StageQualityOverride } from "@/components/network/scenes/quality";
import { FOREVER_FORWARD_BRAND, PALETTES, SPONSOR_FONTS, type SceneBrand } from "@/components/network/scenes/theme";
import { cn } from "@/lib/utils";

/** The settings each scene is used with in the two Forever Forward courses. */
const PRESETS: Record<string, { label: string; config: Record<string, unknown> }[]> = {
  "exploded-computer": [
    { label: "Laptop", config: { device: "laptop" } },
    { label: "Rebuild challenge", config: { device: "laptop", challenge: true } },
    { label: "60-second teaser (Tech Ready Youth)", config: { device: "laptop", teaser: true } },
    { label: "Gaming PC (Press Start)", config: { device: "desktop" } },
    { label: "Gaming PC rebuild", config: { device: "desktop", challenge: true } },
  ],
  "plug-in-bench": [
    { label: "Desk (Father Forward)", config: {} },
    { label: "Streaming setup (Tech Ready Youth)", config: { set: "creator" } },
  ],
  "network-map": [
    { label: "Home and business", config: { start: "home", layouts: ["home", "business"] } },
    { label: "Outage challenge", config: { layouts: ["business"], challenge: true } },
    { label: "First ticket, untimed (Father Forward)", config: { layouts: ["business"], ticket: true } },
  ],
  "speed-lab": [
    { label: "Adults", config: { audience: "adult" } },
    { label: "Teens", config: { audience: "teen" } },
  ],
  "message-journey": [{ label: "Default", config: {} }],
  orbit: [{ label: "Default", config: {} }],
  "data-center": [
    { label: "Run the floor", config: {} },
    { label: "Shift challenge", config: { challenge: true } },
  ],
  "go-live": [
    { label: "Go live (Press Start)", config: {} },
    { label: "Three venues challenge", config: { challenge: true } },
  ],
  "subnet-it": [
    { label: "LAN party (Press Start)", config: {} },
    { label: "Fix-the-LAN challenge", config: { challenge: true } },
  ],
  "the-month": [
    { label: "A set paycheck (Money Forward)", config: { setting: "money-forward-month" } },
    { label: "Same month, with a cushion (Money Forward)", config: { setting: "money-forward-cushion" } },
    { label: "Teen paychecks (First Paycheck)", config: { setting: "first-paycheck-month" } },
    { label: "Uneven money (Money Moves)", config: { setting: "money-moves-uneven" } },
    { label: "System on (Money Moves)", config: { setting: "money-moves-system" } },
    { label: "$5 a week (Money Sprouts)", config: { setting: "money-sprouts-kid" } },
    { label: "Lemonade stand (Money Sprouts)", config: { setting: "money-sprouts-lemonade" } },
    { label: "Business month (Own It)", config: { setting: "own-it-business" } },
    { label: "First summer (Launch Year)", config: { setting: "launch-year-summer" } },
    { label: "First month home (Fresh Start)", config: { setting: "fresh-start-first-month" } },
  ],
  "fast-forward": [
    { label: "Payday move (Money Forward)", config: { setting: "money-forward-paycheck" } },
    { label: "Payoff order (Money Forward)", config: { setting: "money-forward-payoff" } },
    { label: "Keep it going (Money Forward)", config: { setting: "money-forward-long-run" } },
    { label: "What a score costs (Credit Comeback)", config: { setting: "credit-comeback-score-cost" } },
    { label: "Your 12 months (Credit Comeback)", config: { setting: "credit-comeback-twelve-months" } },
    { label: "Down payment (Keys)", config: { setting: "keys-down-payment" } },
    { label: "Checklist timeline (Keys)", config: { setting: "keys-timeline" } },
    { label: "What a fee costs (Built to Last)", config: { setting: "built-to-last-fees" } },
    { label: "Repayment plans (Student Debt, Sorted)", config: { setting: "student-debt-plans" } },
    { label: "Interest, both ways (Money Moves)", config: { setting: "money-moves-interest" } },
    { label: "Future me (Money Moves)", config: { setting: "money-moves-future-me" } },
    { label: "Weeks to a goal (Money Sprouts)", config: { setting: "money-sprouts-goal" } },
    { label: "$2 or $3 a week (Money Sprouts)", config: { setting: "money-sprouts-two-or-three" } },
    { label: "Days missed (In Your Corner)", config: { setting: "in-your-corner-days-missed" } },
    { label: "Five roads (Launch Year)", config: { setting: "launch-year-five-roads" } },
  ],
  "read-it": [
    { label: "Credit report (Pull Your Report)", config: { setting: "credit-report" } },
    { label: "Three problems (Credit Comeback)", config: { setting: "credit-report-full" } },
    { label: "Three AI drafts (Pull Your Report)", config: { setting: "ai-letters" } },
    { label: "Pay stub (First Paycheck)", config: { setting: "first-paycheck-stub" } },
    { label: "Apartment lease (Before You Sign)", config: { setting: "before-you-sign-lease" } },
    { label: "Room rental (Before You Sign)", config: { setting: "before-you-sign-room" } },
    { label: "Dispute answers (Credit Comeback)", config: { setting: "credit-comeback-answers" } },
    { label: "Help program flyer (Keys)", config: { setting: "keys-flyer" } },
    { label: "Beneficiary form (Built to Last)", config: { setting: "built-to-last-beneficiary" } },
    { label: "Retirement statement (Built to Last)", config: { setting: "built-to-last-statement" } },
    { label: "Statutory will (Built to Last)", config: { setting: "built-to-last-will" } },
    { label: "Permit checklist (Own It)", config: { setting: "own-it-permits" } },
    { label: "Profit and loss (Own It)", config: { setting: "own-it-profit" } },
    { label: "Parent portal (In Your Corner)", config: { setting: "in-your-corner-portal" } },
    { label: "Score report and report card (In Your Corner)", config: { setting: "in-your-corner-scores" } },
    { label: "Application checklist (Launch Year)", config: { setting: "launch-year-checklist" } },
    { label: "Job posts (Mother Forward)", config: { setting: "mother-forward-job-posts" } },
    { label: "Blood pressure log (Know Your Numbers)", config: { setting: "know-your-numbers-bp" } },
    { label: "Lab report (Know Your Numbers)", config: { setting: "know-your-numbers-lab" } },
    { label: "Medicine label (Know Your Numbers)", config: { setting: "know-your-numbers-label" } },
    { label: "Food label (Know Your Numbers)", config: { setting: "know-your-numbers-food" } },
    { label: "Rap sheet (Fresh Start)", config: { setting: "fresh-start-record" } },
    { label: "AC work order (Trades)", config: { setting: "trades-work-order" } },
    { label: "Three AI answers (Use It, Check It)", config: { setting: "use-it-ai-answers" } },
  ],
  "real-or-not": [
    { label: "Job scams (Get Hired)", config: { setting: "get-hired-job-scams" } },
    { label: "Elder calls and texts (Hang Up, Look Up)", config: { setting: "hang-up-look-up-elder" } },
    { label: "Debt relief and money flips (Money Forward)", config: { setting: "money-forward-debt-relief" } },
    { label: "Offers on your house (Keys)", config: { setting: "keys-we-buy-houses" } },
    { label: "Your savings (Built to Last)", config: { setting: "built-to-last-guard-it" } },
    { label: "Business mail (Own It)", config: { setting: "own-it-business" } },
    { label: "Teen feed (Money Moves)", config: { setting: "money-moves-teen" } },
    { label: "Teen feed with job cards (Money Moves)", config: { setting: "money-moves-teen", jobCards: true } },
    { label: "Games and apps, kids (Money Sprouts)", config: { setting: "money-sprouts-kid" } },
    { label: "Scholarships (Launch Year)", config: { setting: "launch-year-scholarships" } },
    { label: "Student loan relief (Student Debt, Sorted)", config: { setting: "student-debt-relief" } },
  ],
  "side-by-side": [
    { label: "Borrowing $300 (Money Forward)", config: { setting: "money-forward-300" } },
    { label: "Car loans (Before You Sign)", config: { setting: "before-you-sign-car" } },
    { label: "Tax refund routes (Claim What's Yours)", config: { setting: "claim-whats-yours-refund" } },
    { label: "Aid offers (Count the Real Cost)", config: { setting: "count-the-real-cost-aid" } },
    { label: "Credit-building tools (Credit Comeback)", config: { setting: "credit-comeback-builders" } },
    { label: "Loan Estimates (Keys)", config: { setting: "keys-loan-estimates" } },
    { label: "Teen accounts (Money Moves)", config: { setting: "money-moves-accounts" } },
    { label: "Three paths (Launch Year)", config: { setting: "launch-year-paths" } },
    { label: "Paying for supplies (Young Founders)", config: { setting: "young-founders-supplies" } },
    { label: "Two job offers (Get Hired)", config: { setting: "get-hired-offers" } },
    { label: "Child care options (Mother Forward)", config: { setting: "mother-forward-care" } },
    { label: "Offers plus care (Mother Forward)", config: { setting: "mother-forward-offers" } },
    { label: "Three job offers (Fresh Start)", config: { setting: "fresh-start-jobs" } },
    { label: "Apprenticeship or course (Green Jobs)", config: { setting: "green-jobs-paths" } },
  ],
  "say-it": [
    { label: "Lower rate call (Money Forward)", config: { setting: "money-forward-lower-rate" } },
    { label: "Collector call (Credit Comeback)", config: { setting: "credit-comeback-collector" } },
    { label: "Appraisal second look (Keys)", config: { setting: "keys-appraisal" } },
    { label: "Family money talk (Built to Last)", config: { setting: "built-to-last-family-talk" } },
    { label: "30-second offer (Own It)", config: { setting: "own-it-offer" } },
    { label: "\"That's too much\" (Own It)", config: { setting: "own-it-price" } },
    { label: "Pricing for a neighbor (Young Founders)", config: { setting: "own-it-teen-price" } },
    { label: "Landlord repair (Before You Sign)", config: { setting: "before-you-sign-repair" } },
    { label: "Finance office add-ons (Before You Sign)", config: { setting: "before-you-sign-add-on" } },
    { label: "Grandchild scam call (Hang Up, Look Up)", config: { setting: "hang-up-look-up-grandchild" } },
    { label: "Bank scam call (Hang Up, Look Up)", config: { setting: "hang-up-look-up-bank" } },
    { label: "Pumping at work (Mother Forward)", config: { setting: "mother-forward-pumping" } },
    { label: "Ask for an evaluation (In Your Corner)", config: { setting: "in-your-corner-evaluation" } },
    { label: "Teacher conference (In Your Corner)", config: { setting: "in-your-corner-conference" } },
    { label: "Counselor meeting (Launch Year)", config: { setting: "launch-year-counselor" } },
    { label: "Book a clinic visit (Know Your Numbers)", config: { setting: "know-your-numbers-clinic" } },
    { label: "Doctor visit (Know Your Numbers)", config: { setting: "know-your-numbers-visit" } },
    { label: "Schedule change (Heavy Days)", config: { setting: "heavy-days-schedule" } },
    { label: "Telling your doctor (Heavy Days)", config: { setting: "heavy-days-ask-help" } },
    { label: "A friend in a hard week (Heavy Days)", config: { setting: "heavy-days-friend" } },
    { label: "Trusted adult (Heavy Days, teen)", config: { setting: "heavy-days-teen-adult" } },
    { label: "Friend's worrying post (Heavy Days, teen)", config: { setting: "heavy-days-teen-post" } },
    { label: "Ticket call (First Ticket)", config: { setting: "first-ticket-call" } },
    { label: "Fake manager reset (First Ticket)", config: { setting: "first-ticket-reset" } },
    { label: "Angry caller (First Ticket)", config: { setting: "first-ticket-angry" } },
    { label: "Talking about a record (Fresh Start)", config: { setting: "fresh-start-record" } },
    { label: "Interview warm-up (Get Hired)", config: { setting: "get-hired-interview" } },
    { label: "Nervous patient (Care Careers)", config: { setting: "try-the-job-care" } },
    { label: "No badge (Security)", config: { setting: "try-the-job-security" } },
  ],
  "spot-the-fake": [
    { label: "Sort the inbox (teens)", config: {} },
    { label: "Sort the inbox (adults)", config: { audience: "adult" } },
    { label: "Clear-the-inbox challenge", config: { challenge: true } },
  ],
  "teach-the-machine": [
    { label: "Teach it", config: {} },
    { label: "Challenge", config: { challenge: true } },
  ],
  "next-word": [
    { label: "Build a sentence", config: {} },
    { label: "Catch-the-chatbot challenge", config: { challenge: true } },
  ],
  robot: [
    { label: "Wire a robot", config: {} },
    { label: "Reach-the-light challenge", config: { challenge: true } },
  ],
  "printer-3d": [
    { label: "Print it", config: {} },
    { label: "Rush-job challenge", config: { challenge: true } },
    // A sponsor's classroom printer: enclosed, four spools, the name on the front.
    {
      label: "Enclosed printer",
      config: { printer: { style: "enclosed", shape: "cube", unitLabel: "Color unit", slots: 4, colors: ["#2E8B57", "#F1F1EC", "#F2A93B", "#3E8EDE"] } },
    },
    {
      label: "Enclosed, lid lifts",
      config: { printer: { style: "enclosed", shape: "compact", unitLabel: "Color unit", slots: 2, lid: true } },
    },
  ],
  "code-steps": [
    { label: "Missions", config: {} },
    { label: "Find the bug", config: { mission: "bug" } },
    { label: "Fix-the-bugs challenge", config: { challenge: true } },
  ],
  "data-table": [
    { label: "Ask the table", config: {} },
    { label: "Answer-the-table challenge", config: { challenge: true } },
  ],
};

/** Invented sample sponsors, the same ones the seed uses. */
const SAMPLE_BRANDS: Record<string, SceneBrand> = {
  store: {
    name: "Northstar Market",
    primary: "#2E8B57",
    accent: "#F2C14E",
    logoUrl: "/images/network/sponsors/northstar-market.svg",
    font: SPONSOR_FONTS.condensed.css,
    businessType: "store",
    isSponsor: true,
    isSample: true,
  },
  restaurant: {
    name: "Ember & Oak Grill",
    primary: "#E0603F",
    accent: "#F5A524",
    logoUrl: "/images/network/sponsors/ember-oak-grill.svg",
    font: SPONSOR_FONTS.serif.css,
    businessType: "restaurant",
    isSponsor: true,
    isSample: true,
  },
};

export function SceneGallery({
  scene,
  preset,
  theme,
  brand,
  bare,
  fx,
}: {
  fx: "high" | "medium" | "low" | null;
  scene: string;
  preset: number;
  theme: "ember" | "orbit";
  brand: string;
  bare: boolean;
}) {
  const presets = PRESETS[scene] ?? [{ label: "Default", config: {} }];
  const chosen = presets[Math.min(preset, presets.length - 1)];
  const sceneBrand = SAMPLE_BRANDS[brand] ?? FOREVER_FORWARD_BRAND;
  const palette = PALETTES[theme];
  const href = (change: Partial<{ scene: string; preset: number; theme: string; brand: string }>) => {
    const q = new URLSearchParams({
      scene: change.scene ?? scene,
      preset: String(change.preset ?? (change.scene ? 0 : preset)),
      theme: change.theme ?? theme,
      brand: change.brand ?? brand,
    });
    if (bare) q.set("bare", "1");
    if (fx) q.set("fx", fx);
    return `/learning-network/scenes?${q}`;
  };

  return (
    <div className={cn("space-y-5", bare && "fixed inset-0 z-[60] overflow-y-auto bg-background p-4")}>
      {!bare && (
        <div>
          <h1 className="text-2xl font-bold">Scene gallery</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every interactive scene in the Forever Forward courses, as members see it. Try each course&apos;s colors and a
            sample sponsor.
          </p>
        </div>
      )}
      <nav aria-label="Scenes" className="flex flex-wrap gap-1.5">
        {Object.entries(SCENES).map(([key, s]) => (
          <Link
            key={key}
            href={href({ scene: key })}
            aria-current={key === scene ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              key === scene ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted"
            )}
          >
            {s.label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="flex flex-wrap gap-1.5">
          {presets.map((p, i) => (
            <Link key={p.label} href={href({ preset: i })} className={cn("rounded border px-2 py-0.5", i === preset && "bg-muted font-semibold")}>
              {p.label}
            </Link>
          ))}
        </span>
        <span className="flex gap-1.5">
          <Link href={href({ theme: "ember" })} className={cn("rounded border px-2 py-0.5", theme === "ember" && "bg-muted font-semibold")}>
            Father Forward colors
          </Link>
          <Link href={href({ theme: "orbit" })} className={cn("rounded border px-2 py-0.5", theme === "orbit" && "bg-muted font-semibold")}>
            Tech Ready Youth colors
          </Link>
        </span>
        <span className="flex gap-1.5">
          {[
            ["ff", "Forever Forward"],
            ["store", "Sample store sponsor"],
            ["restaurant", "Sample restaurant sponsor"],
          ].map(([id, label]) => (
            <Link key={id} href={href({ brand: id })} className={cn("rounded border px-2 py-0.5", brand === id && "bg-muted font-semibold")}>
              {label}
            </Link>
          ))}
        </span>
      </div>
      <div className="rounded-2xl p-4 sm:p-6" style={{ background: palette.bg, color: palette.text }}>
        <StageQualityOverride.Provider value={fx}>
          <SceneHost key={`${scene}-${preset}-${theme}-${brand}-${fx}`} scene={scene} config={chosen.config} brand={sceneBrand} palette={palette} />
        </StageQualityOverride.Provider>
      </div>
    </div>
  );
}
