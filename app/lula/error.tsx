"use client";

import { useEffect } from "react";
import { Lost } from "@/components/lula/lost";

export default function LulaError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <Lost title="Something broke" line="It's us, not you. Your points and your planet are safe." again={() => unstable_retry()} />;
}
