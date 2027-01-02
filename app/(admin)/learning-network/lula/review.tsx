"use client";

import { CutOff } from "@/components/admin/record-page";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ReviewGame } from "@/lib/actions/lula-games";
import { SCHOOLS } from "@/lib/lula/school";
import type { FamilyRow } from "@/lib/actions/lula-family";
import type { RoomReport } from "@/lib/actions/lula-safety";
import { reviewPost, reviewTutor, type ReviewPost, type ReviewVideo } from "@/lib/actions/lula-tutors";
import { bucket } from "@/lib/lula/buckets";
import type { Tutor } from "@/lib/lula/tutors";
import type { loadOpen } from "@/lib/actions/lula-open";
import { Families, needsTalk, GameReview, OpenSwitches, Reports, VideoReview } from "./more";

interface Props {
  tutors: Tutor[];
  posts: ReviewPost[];
  videos: ReviewVideo[];
  games: ReviewGame[];
  families: FamilyRow[];
  reports: RoomReport[];
  ready: boolean;
  open: Awaited<ReturnType<typeof loadOpen>>;
}
export function LulaReview({ tutors, posts, videos, games, families, reports, ready, open }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(run: () => Promise<{ success: true } | { success: false; error: string }>, done: string) {
    setBusy(true);
    try {
      const r = await run();
      if (r.success) {
        toast.success(done);
        router.refresh();
      } else toast.error(r.error);
    } catch {
      // The connection dropped or the page is out of date. Without this the buttons stay grey until a reload.
      toast.error("That didn't go through. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  const waiting = [...tutors, ...posts, ...videos, ...games].filter((x) => x.status === "review").length + reports.filter((r) => !r.handled).length + families.filter(needsTalk).length;
  const card = "rounded-xl border border-[#CBD2E3] bg-white p-5 ff-light";
  const shared = { act, busy, card };
  return (
    <div className="max-w-4xl space-y-10 text-[#0F1E45]">
      <CutOff
        lists={[
          { what: "families", shown: families.length, limit: 300 },
          { what: "educators", shown: tutors.length, limit: 200 },
          { what: "educator posts", shown: posts.length, limit: 200 },
        ]}
      />
      <div>
        <h1 className="text-2xl font-bold">LULA</h1>
        <p className="mt-1 text-[var(--ff-muted)]">
          {!ready ? "LULA's tables aren't in the database yet. Run migrations 033, 034 and 035." : waiting ? `${waiting} waiting for you.` : "Nothing waiting."} To add an educator, invite them as an instructor to the school they teach:{" "}
          {SCHOOLS.map((s, i) => (
            <span key={s.id}>
              {i > 0 && ", "}
              <Link href={`/network/${s.org}/manage/members`} className="text-[var(--ff-secondary)] underline underline-offset-4">
                {s.name.toLowerCase()}
              </Link>
            </span>
          ))}
          .
        </p>
        <Link href="/learning-network/lula/tutoring" className="mt-3 inline-block font-semibold text-[var(--ff-secondary)] underline underline-offset-4">
          Tutoring, hours and the educator fund
        </Link>
        <Link href="/learning-network/lula/rewards" className="ml-6 mt-3 inline-block font-semibold text-[var(--ff-secondary)] underline underline-offset-4">
          Rewards and book reports
        </Link>
      </div>
      <Reports reports={reports} {...shared} />
      <OpenSwitches open={open} {...shared} />
      <Families families={families} {...shared} />
      <section id="profiles" className="scroll-mt-6">
        <h2 className="text-lg font-semibold">Profiles</h2>
        <ul className="mt-3 space-y-3">
          {tutors.map((t) => (
            <li key={t.member_id} className={card}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.photo && <img src={t.photo} alt={t.display_name} className="h-20 w-20 rounded-full object-cover" />}
                <div className="flex-1">
                  <p className="font-semibold">
                    {t.display_name} <span className="font-normal text-[var(--ff-muted)]">({t.status === "review" ? "waiting" : t.status})</span>
                  </p>
                  <p>{t.headline}</p>
                </div>
                <div className="flex gap-2">
                  {t.status !== "approved" && (
                    <Button
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(`Is ${t.display_name}'s Live Scan done? Approving puts their page in front of kids.`)) void act(() => reviewTutor(t.member_id, "approved"), "Approved. Their page is live.");
                      }}
                    >
                      Approve
                    </Button>
                  )}
                  {t.status === "approved" && (
                    <Button variant="outline" disabled={busy} onClick={() => act(() => reviewTutor(t.member_id, "paused"), "Paused. Their page is hidden.")}>
                      Pause
                    </Button>
                  )}
                </div>
              </div>
              <dl className="mt-3 space-y-1 text-sm">
                <div><dt className="inline font-medium">Teaches: </dt><dd className="inline">{t.subjects.map((s) => bucket(s).name).join(", ")}</dd></div>
                <div><dt className="inline font-medium">How: </dt><dd className="inline whitespace-pre-wrap">{t.how_i_teach}</dd></div>
                <div><dt className="inline font-medium">Into: </dt><dd className="inline">{t.interests.join(", ") || "Not filled in"}</dd></div>
                {t.bio && <div><dt className="inline font-medium">About: </dt><dd className="inline whitespace-pre-wrap">{t.bio}</dd></div>}
                {t.credentials.length > 0 && <div><dt className="inline font-medium">Credentials to check: </dt><dd className="inline">{t.credentials.join("; ")}</dd></div>}
                {t.ask_me && <div><dt className="inline font-medium">Ask me about: </dt><dd className="inline">{t.ask_me}</dd></div>}
              </dl>
            </li>
          ))}
          {tutors.length === 0 && <li className="text-[var(--ff-muted)]">No profiles yet.</li>}
        </ul>
      </section>
      <section id="posts" className="scroll-mt-6">
        <h2 className="text-lg font-semibold">Posts</h2>
        <ul className="mt-3 space-y-3">
          {posts.map((p) => (
            <li key={p.id} className={card}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-sm text-[var(--ff-muted)]">
                    {p.tutor?.display_name}, {bucket(p.bucket).name}, {p.status === "approved" ? "live" : "waiting"}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap">{p.body}</p>
                  {p.answer && <p className="mt-2 text-sm">Answer: {p.answer}</p>}
                </div>
                <div className="flex gap-2">
                  {p.status === "review" && (
                    <Button disabled={busy} onClick={() => act(() => reviewPost(p.id, "approved"), "Posted.")}>
                      Approve
                    </Button>
                  )}
                  <Button variant="outline" disabled={busy} onClick={() => window.confirm(`Remove "${p.title}"? It leaves this list and can't be brought back here.`) && void act(() => reviewPost(p.id, "removed"), "Removed.")}>
                    Remove
                  </Button>
                </div>
              </div>
            </li>
          ))}
          {posts.length === 0 && <li className="text-[var(--ff-muted)]">No posts yet.</li>}
        </ul>
      </section>
      <VideoReview videos={videos} {...shared} />
      <GameReview games={games} {...shared} />
    </div>
  );
}
