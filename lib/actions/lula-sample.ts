"use server";

import { revalidatePath } from "next/cache";
import { SAMPLE } from "@/lib/lula/sample/mode";
import { Post } from "@/lib/lula/post-rules";
import { sampleFeed } from "@/lib/lula/sample/educators";
import { sampleAddPost, sampleReset, sampleReviewPost } from "@/lib/lula/sample/store";

/** Test mode only: puts the pretend stockroom back how it started. */
export async function resetSample(): Promise<void> {
  if (!SAMPLE) return;
  sampleReset();
  revalidatePath("/lula", "layout");
}

type Result = { success: true } | { success: false; error: string };

/** Test mode only: a post from one of the made-up educators. It waits for a yes, like a real one. */
export async function samplePost(as: string, input: unknown): Promise<Result> {
  if (!SAMPLE) return { success: false, error: "That's only in test mode." };
  const r = Post.safeParse(input);
  if (!r.success) return { success: false, error: r.error.issues[0]?.message ?? "Check it and try again." };
  const tutor = sampleFeed().tutors.find((t) => t.member_id === as);
  if (!tutor) return { success: false, error: "Pick an educator to post as." };
  sampleAddPost({ ...r.data, answer: r.data.answer || null, tutor_id: as });
  revalidatePath("/lula/educators", "layout");
  return { success: true };
}
/** Test mode only: what Forever Forward staff do before anybody sees a post. */
export async function reviewSamplePost(id: string, ok: boolean): Promise<void> {
  if (!SAMPLE) return;
  sampleReviewPost(id, ok ? "approved" : "removed");
  revalidatePath("/lula", "layout");
}
