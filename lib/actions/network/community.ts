"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { alertStaff } from "@/lib/email/notify";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { contactIn, meanWords } from "@/lib/lula/words";
import { canReplyIn, orgPath, POST_FILE_PATH, POST_FILES, shortName } from "@/lib/network/constants";
import { canRunClass } from "@/lib/network/cohorts";
import type { ActionResult, Attachment, NetEvent } from "@/lib/network/types";

/* --------------------------------------------------------------------------
 * Wall + discussions
 * ------------------------------------------------------------------------ */

export interface FeedComment {
  id: string;
  authorId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  kind: "post" | "discussion";
  title: string | null;
  body: string;
  attachments: Attachment[];
  pinned: boolean;
  createdAt: string;
  authorId: string | null;
  authorName: string;
  authorRole: string | null;
  commentCount: number;
  comments: FeedComment[];
}

// Members (some of them teens) see each other as first name and last initial,
// as the privacy policy and the guardian email promise. Never an email address.
async function namesFor(db: AdminClient, ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map();
  const { data } = await db.from("members").select("id, full_name, email").in("id", unique);
  return new Map(
    ((data ?? []) as { id: string; full_name: string | null; email: string }[]).map((m) => [
      m.id,
      shortName(m.full_name || "Member"),
    ])
  );
}

async function loadPosts(
  db: AdminClient,
  orgId: string,
  filter: { kind?: "post" | "discussion"; id?: string },
  withComments: boolean
): Promise<FeedPost[]> {
  let query = db
    .from("net_posts")
    .select("*")
    .eq("org_id", orgId)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (filter.kind) query = query.eq("kind", filter.kind);
  if (filter.id) query = query.eq("id", filter.id);
  const { data: posts } = await query;
  const list = (posts ?? []) as {
    id: string;
    kind: "post" | "discussion";
    title: string | null;
    body: string;
    attachments: Attachment[];
    pinned: boolean;
    created_at: string;
    author_id: string | null;
    thread_key?: string | null;
  }[];
  if (list.length === 0) return [];

  const { data: comments } = await db
    .from("net_comments")
    .select("id, post_id, author_id, body, created_at")
    .in("post_id", list.map((p) => p.id))
    .order("created_at");
  const commentList = (comments ?? []) as {
    id: string;
    post_id: string;
    author_id: string | null;
    body: string;
    created_at: string;
  }[];

  const authorIds = [...list.map((p) => p.author_id), ...commentList.map((c) => c.author_id)];
  const [names, { data: roles }] = await Promise.all([
    namesFor(db, authorIds),
    db.from("net_org_members").select("member_id, role").eq("org_id", orgId).neq("role", "member"),
  ]);
  const roleOf = new Map(
    ((roles ?? []) as { member_id: string; role: string }[]).map((r) => [r.member_id, r.role])
  );

  return list.map((p) => {
    const mine = commentList.filter((c) => c.post_id === p.id);
    return {
      id: p.id,
      kind: p.kind,
      title: p.title,
      body: p.body,
      attachments: Array.isArray(p.attachments) ? p.attachments : [],
      pinned: p.pinned,
      createdAt: p.created_at,
      authorId: p.author_id,
      // Chapter threads are opened by the course, not by a person.
      authorName: p.thread_key ? "Course discussion" : (p.author_id && names.get(p.author_id)) || "Former member",
      authorRole: (p.author_id && roleOf.get(p.author_id)) || null,
      commentCount: mine.length,
      comments: withComments
        ? mine.map((c) => ({
            id: c.id,
            authorId: c.author_id,
            authorName: (c.author_id && names.get(c.author_id)) || "Former member",
            body: c.body,
            createdAt: c.created_at,
          }))
        : [],
    };
  });
}

export async function getWall(orgId: string): Promise<ActionResult<FeedPost[]>> {
  if (!(await authorizeOrg(orgId, "member"))) return NOT_ALLOWED;
  return { success: true, data: await loadPosts(createAdminClient(), orgId, { kind: "post" }, true) };
}

export async function getDiscussions(orgId: string): Promise<ActionResult<FeedPost[]>> {
  if (!(await authorizeOrg(orgId, "member"))) return NOT_ALLOWED;
  return {
    success: true,
    data: await loadPosts(createAdminClient(), orgId, { kind: "discussion" }, false),
  };
}

export async function getDiscussion(orgId: string, postId: string): Promise<ActionResult<FeedPost>> {
  if (!(await authorizeOrg(orgId, "member"))) return NOT_ALLOWED;
  const [post] = await loadPosts(createAdminClient(), orgId, { id: postId }, true);
  if (!post) return { success: false, error: "That discussion is gone." };
  return { success: true, data: post };
}

/** Only files this member uploaded here: never a link to another site, or to somebody else's file. */
function cleanAttachments(input: Attachment[] | undefined, orgId: string, memberId: string): Attachment[] {
  // New files sit in the private place and are handed out by the site. Older ones are in the public bucket.
  const folders = [`${POST_FILE_PATH}${orgId}/${memberId}/`, `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/network/${orgId}/${memberId}/`];
  const mine = (url: string) => folders.some((f) => url.startsWith(f) && /^[\w-]+\.\w+$/.test(url.slice(f.length)));
  return (Array.isArray(input) ? input : [])
    .filter((a) => a && typeof a.url === "string" && mine(a.url))
    .slice(0, 6)
    .map((a) => ({ url: a.url, name: String(a.name ?? "File").slice(0, 120), type: String(a.type ?? "") }));
}

/* --------------------------------------------------------------------------
 * What a post or a reply can't hold, and how fast one person can write
 * ------------------------------------------------------------------------ */

type Author = { id: string; date_of_birth: string | null };

/** Null when it can go. Otherwise, what to tell them. It's a net with holes, so Report stays the backstop. */
function wordsProblem(text: string, author: Author, leader: boolean): string | null {
  if (meanWords(text)) return "Those words don't go through here. Try saying it another way.";
  // Someone under 18, or with no birth date on file, doesn't hand out ways to reach them. Leaders still post links.
  const age = author.date_of_birth ? ageOn(author.date_of_birth) : null;
  if (!leader && (age === null || age < ADULT_AGE) && contactIn(text)) {
    return "Links, phone numbers, emails and other apps don't go through here. Ask your instructor to share it.";
  }
  return null;
}

/** One person, ten minutes: 5 posts or 20 replies. A script could write hundreds. */
async function tooFast(db: AdminClient, table: "net_posts" | "net_comments", authorId: string, max: number): Promise<boolean> {
  const since = new Date(Date.now() - 600_000).toISOString();
  const { count, error } = await db.from(table).select("id", { count: "exact", head: true }).eq("author_id", authorId).gte("created_at", since);
  return !error && (count ?? 0) >= max;
}
const WAIT = "That's a lot at once. Give it a few minutes, then try again.";

export async function createPost(
  orgId: string,
  input: { kind: "post" | "discussion"; title?: string; body: string; attachments?: Attachment[] }
): Promise<ActionResult<{ id: string }>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  // An org can keep starting posts and discussions to its leaders.
  if (access.org.who_can_post === "leaders" && !access.canTeach) {
    return { success: false, error: "In this group, only admins and instructors start posts. You can still reply." };
  }
  const body = input.body.trim();
  const attachments = cleanAttachments(input.attachments, orgId, access.viewer.member.id);
  const title = input.title?.trim() ?? "";
  if (input.kind === "discussion" && title.length < 3) {
    return { success: false, error: "Give your discussion a title." };
  }
  if (!body && attachments.length === 0) return { success: false, error: "Write something first." };
  if (body.length > 8000) return { success: false, error: "That's a bit long. Trim it under 8,000 characters." };
  const problem = wordsProblem(`${title}\n${body}`, access.viewer.member, access.canTeach);
  if (problem) return { success: false, error: problem };

  const db = createAdminClient();
  if (!access.canTeach && (await tooFast(db, "net_posts", access.viewer.member.id, 5))) return { success: false, error: WAIT };
  const { data, error } = await db
    .from("net_posts")
    .insert({
      org_id: orgId,
      author_id: access.viewer.member.id,
      kind: input.kind === "discussion" ? "discussion" : "post",
      title: input.kind === "discussion" ? title.slice(0, 160) : null,
      body,
      attachments,
    })
    .select("id")
    .single();
  if (error || !data) return { success: false, error: error?.message ?? "Could not post." };
  revalidatePath(orgPath(access.org.slug, input.kind === "discussion" ? "discussions" : "home"));
  return { success: true, data: { id: data.id } };
}

export async function deletePost(orgId: string, postId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: post } = await db
    .from("net_posts")
    .select("author_id, attachments")
    .eq("id", postId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!post) return { success: true };
  if (post.author_id !== access.viewer.member.id && !access.canTeach) return NOT_ALLOWED;
  await db.from("net_posts").delete().eq("id", postId);
  // Deleting a post deletes its files too (a minor's right to remove what they posted
  // includes the photo). Only files in this org's folder of the "network" bucket.
  const marker = "/storage/v1/object/public/network/";
  const paths = ((post.attachments ?? []) as Attachment[])
    .map((a) => (a.url.includes(marker) ? decodeURIComponent(a.url.split(marker)[1] ?? "") : ""))
    .filter((p) => p.startsWith(`${orgId}/`));
  if (paths.length) await db.storage.from("network").remove(paths);
  const hidden = ((post.attachments ?? []) as Attachment[])
    .map((a) => (a.url.startsWith(POST_FILE_PATH) ? decodeURIComponent(a.url.slice(POST_FILE_PATH.length)) : ""))
    .filter((p) => p.startsWith(`${orgId}/`) && !p.includes(".."));
  if (hidden.length) await db.storage.from(POST_FILES).remove(hidden);
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}

export async function setPostPinned(orgId: string, postId: string, pinned: boolean): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  await db.from("net_posts").update({ pinned }).eq("id", postId).eq("org_id", orgId);
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}

export async function addComment(
  orgId: string,
  postId: string,
  body: string
): Promise<ActionResult<FeedComment>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access || !canReplyIn(access.org.slug, access.canTeach)) return NOT_ALLOWED;
  const text = body.trim();
  if (!text) return { success: false, error: "Write a reply first." };
  const problem = wordsProblem(text, access.viewer.member, access.canTeach);
  if (problem) return { success: false, error: problem };
  const db = createAdminClient();
  if (!access.canTeach && (await tooFast(db, "net_comments", access.viewer.member.id, 20))) return { success: false, error: WAIT };
  const { data: post } = await db
    .from("net_posts")
    .select("id")
    .eq("id", postId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!post) return { success: false, error: "That post is gone." };
  const { data, error } = await db
    .from("net_comments")
    .insert({ post_id: postId, author_id: access.viewer.member.id, body: text.slice(0, 4000) })
    .select("id, created_at")
    .single();
  if (error || !data) return { success: false, error: error?.message ?? "Could not reply." };
  revalidatePath(orgPath(access.org.slug), "layout");
  return {
    success: true,
    data: {
      id: data.id,
      authorId: access.viewer.member.id,
      authorName: shortName(access.viewer.member.full_name || "Member"),
      body: text,
      createdAt: data.created_at,
    },
  };
}

export async function deleteComment(orgId: string, commentId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: comment } = await db
    .from("net_comments")
    .select("id, author_id, post_id")
    .eq("id", commentId)
    .maybeSingle();
  if (!comment) return { success: true };
  const { data: post } = await db
    .from("net_posts")
    .select("id")
    .eq("id", comment.post_id)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!post) return NOT_ALLOWED;
  if (comment.author_id !== access.viewer.member.id && !access.canTeach) return NOT_ALLOWED;
  await db.from("net_comments").delete().eq("id", commentId);
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Calendar
 *
 * A class's sessions (net_events.cohort_id) are only listed for the learners
 * in that class. Admins and instructors see every event.
 * ------------------------------------------------------------------------ */

const EVENT_FIELDS =
  "id, org_id, offering_id, title, description, location, starts_at, ends_at, cohort_id, module_ids, contact_minutes";

/** Classes whose sessions this viewer sees, or null for every class (admins and instructors). */
async function visibleClassIds(
  db: AdminClient,
  orgId: string,
  access: { canTeach: boolean; viewer: { member: { id: string } } }
): Promise<string[] | null> {
  if (access.canTeach) return null;
  const { data } = await db
    .from("net_enrollments")
    .select("cohort_id")
    .eq("org_id", orgId)
    .eq("member_id", access.viewer.member.id)
    .not("cohort_id", "is", null);
  return [...new Set(((data ?? []) as { cohort_id: string }[]).map((e) => e.cohort_id))].filter((id) =>
    /^[0-9a-f-]{36}$/i.test(id)
  );
}

/** PostgREST filter for "open events, plus sessions of these classes". */
const classFilter = (ids: string[]) => `cohort_id.is.null,cohort_id.in.(${ids.join(",")})`;

function eventRows(data: unknown): NetEvent[] {
  return ((data ?? []) as NetEvent[]).map((e) => ({ ...e, module_ids: Array.isArray(e.module_ids) ? e.module_ids : [] }));
}

export async function listEvents(orgId: string): Promise<ActionResult<NetEvent[]>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 62).toISOString();
  const classes = await visibleClassIds(db, orgId, access);
  let query = db.from("net_events").select(EVENT_FIELDS).eq("org_id", orgId).gte("starts_at", since);
  if (classes) query = classes.length ? query.or(classFilter(classes)) : query.is("cohort_id", null);
  const { data } = await query.order("starts_at").limit(300);
  return { success: true, data: eventRows(data) };
}

/** The next few events, for the home page. */
export async function listUpcomingEvents(orgId: string, limit = 4): Promise<ActionResult<NetEvent[]>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const classes = await visibleClassIds(db, orgId, access);
  let query = db
    .from("net_events")
    .select(EVENT_FIELDS)
    .eq("org_id", orgId)
    .gte("starts_at", new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString());
  if (classes) query = classes.length ? query.or(classFilter(classes)) : query.is("cohort_id", null);
  const { data } = await query.order("starts_at").limit(Math.max(1, Math.min(50, limit)));
  return { success: true, data: eventRows(data) };
}

/**
 * Adds or changes an org event. Class sessions are edited from their class
 * (saveSession in lib/actions/network/cohorts.ts), not here.
 */
export async function saveEvent(
  orgId: string,
  input: {
    id?: string;
    title: string;
    description?: string;
    location?: string;
    startsAt: string;
    endsAt?: string;
    /** The course in this org's catalog the event is about, if any. */
    offeringId?: string | null;
  }
): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const title = input.title.trim();
  if (title.length < 2) return { success: false, error: "Give the event a name." };
  const starts = new Date(input.startsAt);
  if (Number.isNaN(starts.getTime())) return { success: false, error: "Pick a start date and time." };
  const ends = input.endsAt ? new Date(input.endsAt) : null;
  if (ends && (Number.isNaN(ends.getTime()) || ends < starts)) {
    return { success: false, error: "The end time has to be after the start." };
  }

  const db = createAdminClient();
  let offeringId: string | null = null;
  if (input.offeringId) {
    const { data: offering } = await db
      .from("net_offerings")
      .select("id")
      .eq("id", input.offeringId)
      .eq("org_id", orgId)
      .maybeSingle();
    if (!offering) return { success: false, error: "That course isn't in your catalog." };
    offeringId = offering.id as string;
  }
  if (input.id) {
    const { data: current } = await db
      .from("net_events")
      .select("id, cohort_id")
      .eq("id", input.id)
      .eq("org_id", orgId)
      .maybeSingle();
    if (!current) return { success: false, error: "That event is gone." };
    if (current.cohort_id) return { success: false, error: "This is a class session. Change it from the class page." };
  }

  const row = {
    org_id: orgId,
    offering_id: offeringId,
    title: title.slice(0, 160),
    description: input.description?.trim() || null,
    location: input.location?.trim() || null,
    starts_at: starts.toISOString(),
    ends_at: ends ? ends.toISOString() : null,
  };
  const { error } = input.id
    ? await db.from("net_events").update(row).eq("id", input.id).eq("org_id", orgId).is("cohort_id", null)
    : await db.from("net_events").insert({ ...row, created_by: access.viewer.member.id });
  if (error) return { success: false, error: error.message };
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}

export async function deleteEvent(orgId: string, eventId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: event } = await db
    .from("net_events")
    .select("id, cohort_id")
    .eq("id", eventId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!event) return { success: true };
  // A class session can only be removed by someone who runs that class.
  if (
    event.cohort_id &&
    !(await canRunClass(db, { isAdmin: access.isAdmin, memberId: access.viewer.member.id }, orgId, event.cohort_id as string))
  ) {
    return NOT_ALLOWED;
  }
  await db.from("net_events").delete().eq("id", eventId).eq("org_id", orgId);
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Reports: any member can flag a post or reply; admins review them.
 * ------------------------------------------------------------------------ */

export async function reportContent(
  orgId: string,
  target: { postId?: string; commentId?: string },
  reason: string
): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const why = reason.trim();
  if (why.length < 3) return { success: false, error: "Tell the admins what's wrong, in a few words." };
  const db = createAdminClient();
  // The reported content has to belong to this org.
  if (target.postId) {
    const { data } = await db.from("net_posts").select("id").eq("id", target.postId).eq("org_id", orgId).maybeSingle();
    if (!data) return { success: false, error: "That post is gone." };
  } else if (target.commentId) {
    const { data: c } = await db.from("net_comments").select("post_id").eq("id", target.commentId).maybeSingle();
    const { data: p } = c ? await db.from("net_posts").select("id").eq("id", c.post_id).eq("org_id", orgId).maybeSingle() : { data: null };
    if (!p) return { success: false, error: "That reply is gone." };
  } else {
    return { success: false, error: "Nothing to report." };
  }
  const { error } = await db.from("net_reports").insert({
    org_id: orgId,
    post_id: target.postId ?? null,
    comment_id: target.commentId ?? null,
    reporter_id: access.viewer.member.id,
    reason: why.slice(0, 1000),
  });
  if (error) return { success: false, error: error.message };
  revalidatePath(orgPath(access.org.slug, "manage/reports"));
  // The group's own admins see it on their reports page. Forever Forward hears about it too, without the words.
  after(() =>
    alertStaff({
      tag: "network-report",
      subject: `Learning Network: something was reported in ${shortName(access.org.name)}`,
      heading: "A member reported a post or a reply.",
      summary: "It is waiting on the group's reports page. What was written is not in this email.",
      rows: [["Group", access.org.name], ["What", target.postId ? "A post" : "A reply"]],
      adminPath: orgPath(access.org.slug, "manage/reports"),
      adminLabel: "Open the reports page",
      todo: "Check that the group's admin has looked at it. If nobody has, look at it yourself.",
    }).then(() => undefined)
  );
  return { success: true };
}

export interface ReportRow {
  id: string;
  createdAt: string;
  reason: string;
  reporterName: string;
  kind: "post" | "reply";
  postId: string | null;
  commentId: string | null;
  contentAuthor: string;
  content: string;
  /** Where to see it in context. */
  discussionId: string | null;
}

export async function listReports(orgId: string): Promise<ActionResult<ReportRow[]>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: reports } = await db
    .from("net_reports")
    .select("id, created_at, reason, reporter_id, post_id, comment_id")
    .eq("org_id", orgId)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(100);
  const list = (reports ?? []) as { id: string; created_at: string; reason: string; reporter_id: string | null; post_id: string | null; comment_id: string | null }[];
  if (list.length === 0) return { success: true, data: [] };
  const postIds = list.map((r) => r.post_id).filter((x): x is string => !!x);
  const commentIds = list.map((r) => r.comment_id).filter((x): x is string => !!x);
  const [{ data: posts }, { data: comments }] = await Promise.all([
    postIds.length ? db.from("net_posts").select("id, kind, author_id, body, title").in("id", postIds) : Promise.resolve({ data: [] }),
    commentIds.length ? db.from("net_comments").select("id, post_id, author_id, body").in("id", commentIds) : Promise.resolve({ data: [] }),
  ]);
  const postRows = (posts ?? []) as { id: string; kind: string; author_id: string | null; body: string; title: string | null }[];
  const commentRows = (comments ?? []) as { id: string; post_id: string; author_id: string | null; body: string }[];
  const parentIds = commentRows.map((c) => c.post_id);
  const { data: parents } = parentIds.length ? await db.from("net_posts").select("id, kind").in("id", parentIds) : { data: [] };
  const parentKind = new Map(((parents ?? []) as { id: string; kind: string }[]).map((p) => [p.id, p.kind]));
  const names = await namesFor(db, [
    ...list.map((r) => r.reporter_id),
    ...postRows.map((p) => p.author_id),
    ...commentRows.map((c) => c.author_id),
  ]);
  const nameOf = (id: string | null) => (id && names.get(id)) || "Former member";
  return {
    success: true,
    data: list.map((r) => {
      const post = r.post_id ? postRows.find((p) => p.id === r.post_id) : undefined;
      const comment = r.comment_id ? commentRows.find((c) => c.id === r.comment_id) : undefined;
      return {
        id: r.id,
        createdAt: r.created_at,
        reason: r.reason,
        reporterName: nameOf(r.reporter_id),
        kind: comment ? "reply" : "post",
        postId: r.post_id,
        commentId: r.comment_id,
        contentAuthor: nameOf(comment?.author_id ?? post?.author_id ?? null),
        content: comment?.body ?? [post?.title, post?.body].filter(Boolean).join("\n\n") ?? "",
        discussionId: post?.kind === "discussion" ? post.id : comment && parentKind.get(comment.post_id) === "discussion" ? comment.post_id : null,
      };
    }),
  };
}

/** Close a report, optionally removing the post or reply it's about. */
export async function resolveReport(orgId: string, reportId: string, removeContent: boolean): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: r } = await db.from("net_reports").select("id, post_id, comment_id").eq("id", reportId).eq("org_id", orgId).maybeSingle();
  if (!r) return { success: false, error: "Report not found." };
  const now = new Date().toISOString();
  // Close every open report about the same content, not just this one.
  const same = r.comment_id
    ? db.from("net_reports").update({ status: "resolved", resolved_by: access.viewer.member.id, resolved_at: now }).eq("org_id", orgId).eq("comment_id", r.comment_id)
    : db.from("net_reports").update({ status: "resolved", resolved_by: access.viewer.member.id, resolved_at: now }).eq("org_id", orgId).eq("post_id", r.post_id!);
  await same;
  if (removeContent) {
    if (r.comment_id) await db.from("net_comments").delete().eq("id", r.comment_id);
    else if (r.post_id) await db.from("net_posts").delete().eq("id", r.post_id).eq("org_id", orgId);
  }
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}
