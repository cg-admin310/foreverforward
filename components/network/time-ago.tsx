"use client";

import { timeAgo } from "@/components/network/ui";

export function TimeAgo({ iso }: { iso: string }) {
  return <span suppressHydrationWarning>{timeAgo(iso)}</span>;
}
