"use client";

import { useState } from "react";
import { CalendarPlus, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface EventButtonsProps {
  title: string;
  url: string;
  /** Left out once the event is over or called off. */
  calendar?: { google: string; file: string };
  onDark: boolean;
}

export function EventButtons({ title, url, calendar, onDark }: EventButtonsProps) {
  const [note, setNote] = useState("");
  const look = onDark ? "border-white/20 text-white hover:bg-white/10" : "";

  const share = async () => {
    setNote("");
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // They closed the share sheet.
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied. Paste it anywhere to share.");
    } catch {
      setNote(`Copy this link to share: ${url}`);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="outline" size="sm" className={look} onClick={share}>
          <Share2 className="h-4 w-4 mr-2" aria-hidden />
          Share event
        </Button>
        {calendar && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" className={look} />}>
              <CalendarPlus className="h-4 w-4 mr-2" aria-hidden />
              Add to calendar
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuItem
                className="cursor-pointer px-3 py-2.5"
                render={<a href={calendar.google} target="_blank" rel="noopener noreferrer" />}
              >
                Google Calendar
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer px-3 py-2.5" render={<a href={calendar.file} />}>
                Apple, Outlook or other
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <p role="status" className={`text-sm break-words ${note ? "mt-3" : ""} ${onDark ? "text-white/80" : "text-[var(--ff-muted)]"}`}>
        {note}
      </p>
    </div>
  );
}
