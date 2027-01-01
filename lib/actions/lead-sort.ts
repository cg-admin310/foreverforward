"use server";

// Staff ask the AI to sort a lead again.

import { classifyLead } from "@/lib/ai/classify-lead";
import { getStaffUser } from "@/lib/auth";

export async function triggerClassification(leadId: string) {
  await getStaffUser();
  return classifyLead(leadId);
}
