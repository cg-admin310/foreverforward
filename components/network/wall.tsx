"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Flag, Paperclip, Pin, Trash2, X } from "lucide-react";
import {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  reportContent,
  setPostPinned,
  type FeedComment,
  type FeedPost,
} from "@/lib/actions/network/community";
import type { Attachment } from "@/lib/network/types";
import { Avatar, Button, EmptyState, Notice, Panel, Pill, inputClass, timeAgo } from "@/components/network/ui";
import { cn } from "@/lib/utils";

interface Me {
  id: string;
  name: string;
  canTeach: boolean;
  /** False when this org keeps starting posts to its admins and instructors. */
  canPost?: boolean;
  /** False where only admins and instructors may write at all. */
  canReply?: boolean;
}

/** Flag a post or reply for the org's admins. Anyone can, on anything they didn't write. */
function ReportButton({ orgId, target, small = false }: { orgId: string; target: { postId?: string; commentId?: string }; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await reportContent(orgId, target, reason);
    setBusy(false);
    if (!res.success) return setError(res.error ?? "Could not send the report.");
    setDone(true);
  };

  if (done) return <span className="text-xs text-[var(--ff-muted)]">Reported. An admin will take a look.</span>;
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "rounded-md text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#0F1E45]",
          small ? "inline-flex min-h-6 min-w-6 items-center justify-center p-1 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100" : "p-1.5"
        )}
        aria-label={target.commentId ? "Report reply" : "Report post"}
        title="Report"
      >
        <Flag className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </button>
    );
  }
  return (
    <form method="post" onSubmit={send} className="mt-2 flex w-full flex-wrap items-center gap-2 rounded-lg border border-[#D5DBEA] bg-white ff-light p-2">
      <input
        className={cn(inputClass, "min-w-0 flex-1 py-1.5 text-sm")}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="What's wrong? Only admins see this."
        aria-label="Why you're reporting this"
        autoFocus
      />
      <Button type="submit" size="sm" busy={busy} disabled={reason.trim().length < 3}>
        Report
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
      {error && <p role="alert" className="w-full text-xs text-[#96291A]">{error}</p>}
    </form>
  );
}

const isImage = (a: Attachment) => a.type.startsWith("image/");

async function uploadFile(orgId: string, file: File): Promise<{ attachment?: Attachment; error?: string }> {
  const form = new FormData();
  form.append("orgId", orgId);
  form.append("file", file);
  form.append("use", "post");
  try {
    const res = await fetch("/api/network/upload", { method: "POST", body: form });
    const data = (await res.json()) as Attachment & { error?: string };
    if (!res.ok) return { error: data.error ?? "Upload failed." };
    return { attachment: { url: data.url, name: data.name, type: data.type } };
  } catch {
    return { error: "Upload failed. Check your connection and try again." };
  }
}

/* --------------------------------------------------------------------------
 * Composer
 * ------------------------------------------------------------------------ */

export function Composer({
  orgId,
  orgName,
  me,
  kind = "post",
  onPosted,
}: {
  orgId: string;
  orgName: string;
  me: Me;
  kind?: "post" | "discussion";
  onPosted?: (id: string) => void;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  // The new post shows once the page reloads its feed; the button stays busy until then.
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    setUploading(true);
    for (const file of Array.from(files).slice(0, 6 - attachments.length)) {
      const res = await uploadFile(orgId, file);
      if (res.attachment) setAttachments((prev) => [...prev, res.attachment!]);
      else setError(res.error ?? "Upload failed.");
    }
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await createPost(orgId, { kind, title, body, attachments });
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not post.");
      return;
    }
    setTitle("");
    setBody("");
    setAttachments([]);
    if (onPosted) onPosted(res.data.id);
    else startRefresh(() => router.refresh());
  };

  const discussion = kind === "discussion";
  return (
    <Panel className="p-4 sm:p-5">
      <form method="post" onSubmit={submit}>
        <div className="flex gap-3">
          <Avatar name={me.name} />
          <div className="min-w-0 flex-1 space-y-3">
            {discussion && (
              <input
                className={inputClass}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What do you want to talk about?"
                aria-label="Discussion title"
                maxLength={160}
              />
            )}
            <textarea
              className={cn(inputClass, "min-h-[84px] resize-y")}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={discussion ? "Add the details…" : `Share something with ${orgName}…`}
              aria-label={discussion ? "Details" : "Write a post"}
            />
            {attachments.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {attachments.map((a) => (
                  <li
                    key={a.url}
                    className="flex max-w-full items-center gap-2 rounded-md border border-[#D5DBEA] bg-[#F0F3FA] ff-light py-1 pl-2.5 pr-1 text-sm"
                  >
                    <span className="truncate">{a.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((x) => x.url !== a.url))}
                      className="rounded p-1 text-[var(--ff-subtle)] hover:bg-black/5"
                      aria-label={`Remove ${a.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {error && <Notice>{error}</Notice>}
            <div className="flex items-center justify-between gap-3">
              <input
                ref={fileInput}
                type="file"
                multiple
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => pick(e.target.files)}
                accept="image/png,image/jpeg,image/webp,image/gif,.pdf,.docx,.xlsx,.pptx,.txt"
              />
              <Button
                variant="ghost"
                size="sm"
                busy={uploading}
                disabled={attachments.length >= 6}
                onClick={() => fileInput.current?.click()}
              >
                {!uploading && <Paperclip className="h-4 w-4" aria-hidden />}
                {uploading ? "Uploading…" : "Add a photo or file"}
              </Button>
              <Button type="submit" busy={busy || refreshing} disabled={uploading}>
                {discussion ? "Start discussion" : "Post"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Post + replies
 * ------------------------------------------------------------------------ */

function Attachments({ items }: { items: Attachment[] }) {
  if (items.length === 0) return null;
  const images = items.filter(isImage);
  const files = items.filter((a) => !isImage(a));
  return (
    <div className="mt-3 space-y-2">
      {images.length > 0 && (
        <div className={cn("grid gap-2", images.length > 1 && "grid-cols-2")}>
          {images.map((a) => (
            <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={a.url}
                alt={a.name}
                className={cn("w-full rounded-lg object-cover", images.length > 1 ? "aspect-square" : "max-h-[420px]")}
              />
            </a>
          ))}
        </div>
      )}
      {files.map((a) => (
        <a
          key={a.url}
          href={a.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-lg border border-[#D5DBEA] px-3 py-2.5 text-sm font-medium hover:border-[#0F1E45]/40"
        >
          <FileText className="h-4 w-4 shrink-0 text-[var(--ff-subtle)]" aria-hidden />
          <span className="truncate">{a.name}</span>
        </a>
      ))}
    </div>
  );
}

export function Replies({
  orgId,
  postId,
  initial,
  me,
  placeholder = "Write a reply…",
}: {
  orgId: string;
  postId: string;
  initial: FeedComment[];
  me: Me;
  placeholder?: string;
}) {
  const [comments, setComments] = useState(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    const res = await addComment(orgId, postId, text);
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not reply.");
      return;
    }
    setComments((prev) => [...prev, res.data!]);
    setText("");
  };

  const remove = async (id: string) => {
    setComments((prev) => prev.filter((c) => c.id !== id));
    await deleteComment(orgId, id);
  };

  return (
    <div className="space-y-3">
      {comments.map((c) => (
        <div key={c.id} className="group flex gap-2.5">
          <Avatar name={c.authorName} size={28} />
          <div className="min-w-0 flex-1 rounded-lg bg-[#F0F3FA] ff-light px-3 py-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold">{c.authorName}</span>
              <span className="text-xs text-[var(--ff-subtle)]" suppressHydrationWarning>
                {timeAgo(c.createdAt)}
              </span>
              {c.authorId !== me.id && (
                <span className="ml-auto">
                  <ReportButton orgId={orgId} target={{ commentId: c.id }} small />
                </span>
              )}
              {(c.authorId === me.id || me.canTeach) && (
                <button
                  type="button"
                  onClick={() => remove(c.id)}
                  className="ml-auto inline-flex min-h-6 min-w-6 items-center justify-center rounded p-1 text-[var(--ff-subtle)] opacity-0 hover:text-[#A3301F] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                  aria-label="Delete reply"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <p className="whitespace-pre-line break-words text-[15px] text-[#1B2D5C]">{c.body}</p>
          </div>
        </div>
      ))}
      {error && <Notice>{error}</Notice>}
      {me.canReply !== false && (
        <form method="post" onSubmit={send} className="flex items-center gap-2.5">
          <Avatar name={me.name} size={28} />
          <input
            className={cn(inputClass, "py-2")}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
          />
          <Button type="submit" variant="outline" size="sm" busy={busy} disabled={!text.trim()}>
            Reply
          </Button>
        </form>
      )}
    </div>
  );
}

export function PostCard({ orgId, post, me }: { orgId: string; post: FeedPost; me: Me }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const canDelete = post.authorId === me.id || me.canTeach;

  const pin = async () => {
    await setPostPinned(orgId, post.id, !post.pinned);
    router.refresh();
  };
  const [gone, setGone] = useState(false);
  const remove = async () => {
    const res = await deletePost(orgId, post.id);
    if (res.success) setGone(true);
    router.refresh();
  };

  if (gone) return null;

  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar name={post.authorName} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold">{post.authorName}</span>
            {post.authorRole && <Pill tone="accent">{post.authorRole === "admin" ? "Admin" : "Instructor"}</Pill>}
            {post.pinned && (
              <Pill tone="warn">
                <Pin className="h-3 w-3" aria-hidden /> Pinned
              </Pill>
            )}
          </div>
          <p className="text-xs text-[var(--ff-subtle)]" suppressHydrationWarning>
            {timeAgo(post.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {post.authorId !== me.id && <ReportButton orgId={orgId} target={{ postId: post.id }} />}
          {me.canTeach && (
            <button
              type="button"
              onClick={pin}
              className="rounded-md p-1.5 text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#0F1E45]"
              aria-label={post.pinned ? "Unpin post" : "Pin post to the top"}
              title={post.pinned ? "Unpin" : "Pin to the top"}
            >
              <Pin className={cn("h-4 w-4", post.pinned && "fill-current")} />
            </button>
          )}
          {canDelete &&
            (confirming ? (
              <span className="flex items-center gap-1 text-sm">
                <Button variant="danger" size="sm" onClick={remove}>
                  Delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                  Keep
                </Button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-md p-1.5 text-[var(--ff-subtle)] hover:bg-black/5 hover:text-[#A3301F]"
                aria-label="Delete post"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ))}
        </div>
      </div>

      {post.title && <h2 className="mt-3 text-lg font-bold tracking-tight">{post.title}</h2>}
      {post.body && (
        <p className="mt-3 whitespace-pre-line break-words text-[16px] leading-relaxed text-[#1B2D5C]">{post.body}</p>
      )}
      <Attachments items={post.attachments} />

      <div className="mt-4 border-t border-[#E9EDF6] pt-4">
        <Replies orgId={orgId} postId={post.id} initial={post.comments} me={me} />
      </div>
    </Panel>
  );
}

export function Wall({
  orgId,
  orgName,
  posts,
  me,
}: {
  orgId: string;
  orgName: string;
  posts: FeedPost[];
  me: Me;
}) {
  return (
    <div className="space-y-4">
      {me.canPost === false ? (
        <p className="rounded-xl border border-[#D5DBEA] bg-white ff-light px-4 py-3 text-sm text-[var(--ff-muted)]">
          In {orgName}, admins and instructors start posts.{me.canReply !== false && " You can reply to anything below."}
        </p>
      ) : (
        <Composer orgId={orgId} orgName={orgName} me={me} />
      )}
      {posts.length === 0 ? (
        <EmptyState
          title="The wall is quiet"
          body={me.canReply === false ? "News from your instructors will show up here." : "Be the first to say hello, share a win, or post a photo from the last meetup."}
        />
      ) : (
        posts.map((post) => <PostCard key={post.id} orgId={orgId} post={post} me={me} />)
      )}
    </div>
  );
}
