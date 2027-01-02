// Fixed choices shared by a staff screen and the save behind it.

/** The kinds of help on the resource list. Travis searches by the same keys. */
export const RESOURCE_KINDS = [
  { key: "housing", name: "Housing" },
  { key: "employment", name: "Work" },
  { key: "legal", name: "Legal help" },
  { key: "health", name: "Health" },
  { key: "education", name: "School and training" },
  { key: "financial", name: "Money help" },
  { key: "food", name: "Food" },
  { key: "other", name: "Other" },
] as const;

/** Whether someone in the workforce pool can take client work. */
export const AVAILABILITY = [
  { key: "available", name: "Available" },
  { key: "assigned", name: "Assigned" },
  { key: "unavailable", name: "Not available" },
] as const;

/** The steps of bringing a new IT client on. Ticks are kept in the client's history, so who ticked what is on file. */
export const ONBOARDING_STEPS = [
  { key: "network_audit", label: "Network audit done" },
  { key: "user_accounts", label: "User accounts created" },
  { key: "monitoring", label: "Monitoring set up on their devices" },
  { key: "documentation", label: "Their setup written down" },
  { key: "training", label: "Staff shown how to ask for help" },
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]["key"];
