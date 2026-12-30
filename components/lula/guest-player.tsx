import Link from "next/link";
import { PlayerLineup } from "./player-lineup";

/** My page for somebody playing without an account. Their player still counts, on this device. */
export function GuestPlayer() {
  return (
    <div className="paper-room pb-16 pt-10 sm:pt-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h1 className="lula-shout text-5xl sm:text-7xl">Pick your player</h1>
        <p className="mb-7 mt-3 max-w-xl text-lg font-medium">Eight everyday looks, four suits you earn. Switch any time.</p>
      </div>
      <PlayerLineup home />
      <p className="mx-auto mt-10 max-w-7xl px-4 text-lg sm:px-6">
        You&apos;re saved on this device.{" "}
        <Link href="/lula/sign-in" className="font-bold underline underline-offset-4">
          Sign in
        </Link>{" "}
        to keep your player everywhere.
      </p>
    </div>
  );
}
