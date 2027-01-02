export const dynamic = "force-dynamic";

import { getEmails, getEmailStats } from "@/lib/actions/emails";
import { EmailsClient } from "./emails-client";

export const metadata = { title: "Emails" };

export default async function EmailsPage() {
  const [emailsResult, statsResult] = await Promise.all([getEmails({ limit: 50 }), getEmailStats()]);

  return (
    <EmailsClient
      initialEmails={emailsResult.data?.emails || []}
      initialTotal={emailsResult.data?.total || 0}
      // Null when the numbers couldn't be read, so they never show as 0.
      stats={statsResult.success ? statsResult.data ?? null : null}
      listFailed={!emailsResult.success}
    />
  );
}
