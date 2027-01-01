"use server";

// Staff ask the AI to sort a lead again.

import { classifyLead } from "@/lib/ai/classify-lead";
import { getStaffFor } from "@/lib/auth";

export async function triggerClassification(leadId: string) {
  await getStaffFor("/leads");
  return classifyLead(leadId);
}
