"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { markReceiptMailed, resendGiftReceipt, sendDonorStatement } from "@/lib/actions/donors";

function useSend() {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const run = (send: () => Promise<{ success: true } | { success: false; error: string }>, done: string) =>
    start(async () => {
      const res = await send().catch(() => null);
      setNote(res?.success ? done : res?.error ?? "That didn't work. Please try again.");
      router.refresh();
    });
  return { note, busy, run };
}

export function ReceiptButtons({ id, sentOn, error, canEmail }: { id: string; sentOn: string; error: string; canEmail: boolean }) {
  const { note, busy, run } = useSend();
  return (
    <div className="text-right">
      <div className="flex flex-wrap justify-end gap-2">
        {canEmail && (
          <Button size="sm" variant={sentOn ? "outline" : "default"} disabled={busy} onClick={() => run(() => resendGiftReceipt(id), "Sent.")}>
            {busy ? "Sending..." : sentOn ? "Send again" : "Send receipt"}
          </Button>
        )}
        <Button asChild size="sm" variant="outline">
          <a href={`/print/receipt/${id}`} target="_blank" rel="noopener">Print</a>
        </Button>
        {!canEmail && !sentOn && (
          <Button size="sm" disabled={busy} onClick={() => run(() => markReceiptMailed(id), "Saved.")}>I mailed it</Button>
        )}
      </div>
      <p role="status" className="mt-1 text-xs text-[#5A6688]">{note || (sentOn ? `Receipt sent ${sentOn === "yes" ? "" : sentOn}` : error ? `Not sent: ${error}` : "Receipt not sent yet")}</p>
    </div>
  );
}

export function StatementButtons({ id, year, canEmail, sentOn }: { id: string; year: number; canEmail: boolean; sentOn: string }) {
  const { note, busy, run } = useSend();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {canEmail && (
        <Button size="sm" disabled={busy} onClick={() => run(() => sendDonorStatement(id, year), "Sent.")}>
          {busy ? "Sending..." : `Email ${year} statement`}
        </Button>
      )}
      <Button asChild size="sm" variant="outline">
        <a href={`/print/statement/${id}?year=${year}`} target="_blank" rel="noopener">Print or save as PDF</a>
      </Button>
      <p role="status" className="text-sm text-[#5A6688]">{note || (sentOn ? `Sent ${sentOn}` : "Not sent yet")}</p>
    </div>
  );
}
