"use client";

import { KidRewards } from "@/components/lula/family/rewards";
import type { FamilyKid } from "@/lib/actions/lula-family";
import type { FamilyRewards } from "@/lib/actions/lula-rewards";
import { useLula } from "@/lib/lula/progress";
import { balance } from "@/lib/lula/wallet";

/** The real family page's rewards box, with the pretend kid in it. */
export function TestFamily({ data, kid }: { data: FamilyRewards; kid: string }) {
  const have = balance(useLula());
  return <KidRewards kid={{ id: kid, name: "Test kid" } as FamilyKid} open={{ messages: true, voice: true, prizes: true, deck: true }} data={{ ...data, points: { [kid]: have } }} />;
}
