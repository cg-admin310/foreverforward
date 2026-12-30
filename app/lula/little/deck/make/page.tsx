import { redirect } from "next/navigation";
import { DECK } from "@/lib/lula/little/deck/deck";

/** Making things lives on the same page as the games now. */
export default function DeckMakePage() {
  redirect(`${DECK}/games#comic`);
}
