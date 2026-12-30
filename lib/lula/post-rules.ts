// What an educator may put in front of kids. The real site and test mode share it.

import { z } from "zod";
import { BUCKETS, type BucketId } from "./buckets";
import { CONTACT } from "./contact";

export const ids = BUCKETS.map((b) => b.id) as [BucketId, ...BucketId[]];

// Kids shouldn't be sent off the site or handed a way to reach a tutor alone.
export const clean = (max: number, min = 0, need = "Fill in every box.") =>
  z.string().trim().min(min, need).max(max).refine((s) => !CONTACT.test(s), "Leave out links, phone numbers, emails and social accounts. Families reach you through Forever Forward.");

export const Post = z.object({
  bucket: z.enum(ids),
  kind: z.enum(["tip", "challenge", "behind"]),
  title: clean(70, 3, "Add a title."),
  body: clean(500, 10, "Write a little more."),
  answer: clean(300),
}).refine((p) => p.kind !== "challenge" || !!p.answer, "Add the answer, so they can check their guess.");
