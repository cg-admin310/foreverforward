import type { DonorTier } from "@/types/database";

/** The tier a donor's total giving puts them in. */
export function donorTier(totalGiven: number): DonorTier {
  if (totalGiven >= 10000) return "founding";
  if (totalGiven >= 2500) return "champion";
  if (totalGiven >= 500) return "supporter";
  return "friend";
}
