"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/network/ui";

/** Prints the page. The record page's print styles leave only the record on paper. */
export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <Button variant="outline" size="sm" onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden />
      {label}
    </Button>
  );
}
