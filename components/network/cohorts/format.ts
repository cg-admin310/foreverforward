// Small display helpers shared by the class components.

import type { CohortStatus } from "@/lib/network/types";
import { formatDay } from "@/components/network/ui";

export const CLASS_STATUS_LABEL: Record<CohortStatus, string> = {
  planned: "Planned",
  active: "Running",
  closed: "Closed",
};

export function classDates(startsOn: string | null, endsOn: string | null): string {
  if (startsOn && endsOn) return `${formatDay(startsOn)} to ${formatDay(endsOn)}`;
  if (startsOn) return `Starts ${formatDay(startsOn)}`;
  return "Date to be announced";
}
