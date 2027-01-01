import Link from "next/link";
import { Lock } from "lucide-react";
import { SayButton } from "@/components/lula/little/say-button";

/** Your planet, your points and your progress are yours, so they wait behind your sign-in. */
export function SignInFirst({ little = false, parent, what, back }: { little?: boolean; parent: boolean; /** What they came for, when it isn't their planet or base. "time": their free turn is over. */ what?: "track" | "time"; /** The page to come back to. */ back?: string }) {
  const time = what === "time";
  const title = time ? "Want to keep going?" : parent ? "This belongs to your kid" : what ? "Sign in to start a track" : little ? "Your planet is waiting for you" : "Sign in to open your base";
  const line = time
    ? little
      ? "That was your free turn for today. Get your grown-up to sign you up. It's free! Then you can play any time."
      : "That was your free time for today. An account is free, and a parent or guardian sets it up with you. Then you can play any time."
    : parent
    ? what
      ? "Kids do tracks from their own sign-in. You can pick one for them, and see how it's going, under Tracks."
      : "Planets and points stay in each kid's own account. You can see how they're doing on your family page."
    : what
      ? "We save your place every day, so you need your own sign-in."
    : little
      ? "Only you can open it. Sign in to see your planet, your points and everything you finished."
      : "Your planet, your points and everything you've finished live here. Sign in and pick up where you left off.";
  const button = little ? "little-btn" : "lula-btn !min-h-14 text-lg";
  const plain = little ? "little-btn little-btn-plain" : "lula-btn lula-btn-quiet !min-h-14 text-lg";
  const Title = little ? "h2" : "h1";
  return (
    <div className={little ? "mt-7" : "mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16"}>
      <div className="relative isolate grid min-h-[34rem] content-end overflow-hidden rounded-[2rem] bg-[#070b20] p-4 sm:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/tessel-orbit.webp" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className={little ? "max-w-xl rounded-[1.8rem] bg-[#fffdf5] p-6 text-[#101d38] sm:p-8" : "max-w-xl rounded-2xl bg-[var(--deep)] p-6 sm:p-8"}>
          <Lock className="h-9 w-9" aria-hidden />
          <Title className={little ? "mt-3 text-4xl sm:text-5xl" : "lula-shout mt-3 text-4xl sm:text-5xl"}>{title}</Title>
          <p className="mt-3 flex items-start gap-4 text-xl leading-snug">
            <span className="flex-1">{line}</span>
            {little && <SayButton text={`${title}. ${line}`} label="Read this to me" />}
          </p>
          <p className="mt-6 flex flex-wrap gap-3">
            {time && <Link href="/lula/family#set-up" className={button}>Sign up free</Link>}
            <Link href={parent ? (what ? "/lula/family/tracks" : "/lula/family") : back ? `/lula/sign-in?to=${back}` : "/lula/sign-in"} className={time ? plain : button}>
              {parent ? (what ? "See the tracks" : "My family") : "Sign in"}
            </Link>
            {!parent && !time && (
              <Link href="/lula/family" className={plain}>
                {little ? "Get my grown-up" : "Get an account"}
              </Link>
            )}
          </p>
          {!parent && <p className="mt-5 text-lg">{time ? "What you finished comes with you when you sign up on this device." : little ? "No account yet? You get a free turn every day to play, color and read." : "No account yet? You get some free time every day in the arcade, the courses and The Center."}</p>}
        </div>
      </div>
    </div>
  );
}
