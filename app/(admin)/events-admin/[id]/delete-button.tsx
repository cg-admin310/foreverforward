"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteEvent, setEventCancelled } from "@/lib/actions/events";

interface DeleteEventButtonProps {
  eventId: string;
  eventTitle: string;
  cancelled: boolean;
  /** How many sign-ups the event has. Null when that could not be read. */
  signUps: number | null;
}

/** Cancel (keeps everything) or delete (only when nobody is signed up). */
export function DeleteEventButton({ eventId, eventTitle, cancelled, signUps }: DeleteEventButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<"cancel" | "delete" | null>(null);

  const canDelete = signUps === 0;

  const run = async () => {
    setBusy(true);
    if (ask === "delete") {
      const result = await deleteEvent(eventId);
      if (result.success) {
        toast.success(`${eventTitle} was deleted.`);
        router.push("/events-admin");
        return;
      }
      toast.error(result.error || "The event was not deleted. Try again.");
    } else {
      const result = await setEventCancelled(eventId, !cancelled);
      if (result.success) {
        toast.success(cancelled ? "The event is back on. Sign-ups are open again." : "The event is cancelled. Sign-ups are closed.");
        router.refresh();
      } else {
        toast.error(result.error || "That didn't save. Try again.");
      }
    }
    setBusy(false);
    setAsk(null);
  };

  if (ask) {
    return (
      <div role="alertdialog" aria-label={ask === "delete" ? "Delete this event?" : "Cancel this event?"} className="max-w-sm rounded-lg border border-red-200 bg-red-50 p-3 text-left">
        <p className="text-sm font-medium text-red-800">
          {ask === "delete" ? "Delete this event for good?" : cancelled ? "Bring this event back?" : "Cancel this event?"}
        </p>
        <p className="mt-1 text-sm text-red-700">
          {ask === "delete"
            ? "Nobody is signed up, so nothing else is lost. This can't be undone."
            : cancelled
              ? "Sign-ups open again. Nobody is emailed."
              : `It stays on file with ${signUps === null ? "its sign-ups" : signUps === 1 ? "its 1 sign-up" : `its ${signUps} sign-ups`}. Sign-ups close. Nobody is emailed and nobody is refunded: do those yourself.`}
        </p>
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setAsk(null)} disabled={busy}>
            Go back
          </Button>
          <Button size="sm" onClick={run} disabled={busy} className="bg-red-600 text-white hover:bg-red-700">
            {busy ? "Working..." : ask === "delete" ? "Delete event" : cancelled ? "Bring it back" : "Cancel event"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => setAsk("cancel")} className="text-red-600 hover:bg-red-50 hover:text-red-700">
        {cancelled ? <RotateCcw className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
        {cancelled ? "Bring back" : "Cancel event"}
      </Button>
      {canDelete && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Delete ${eventTitle}`}
          onClick={() => setAsk("delete")}
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
