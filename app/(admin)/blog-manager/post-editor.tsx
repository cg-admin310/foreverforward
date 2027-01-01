"use client";

// Write or change a post. "Draft with AI" opens the same window with one extra
// box: say what the post should cover, and the draft lands here to be edited.

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BlogCategory, BlogPost } from "@/types/database";
import { createBlogPost, generateBlogDraft, updateBlogPost } from "@/lib/actions/blog";

interface PostEditorProps {
  post?: BlogPost;
  withAi?: boolean;
  categories: BlogCategory[];
  onClose: () => void;
  onSaved: (post: BlogPost) => void;
}

const box = "w-full border border-[#CBD2E3] rounded-lg px-3 py-2 text-sm bg-white";

const slugFrom = (title: string) =>
  title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export function PostEditor({ post, withAi, categories, onClose, onSaved }: PostEditorProps) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [categoryId, setCategoryId] = useState(post?.category_id ?? "");
  const [topic, setTopic] = useState("");
  const [fromAi, setFromAi] = useState(false);
  const [busy, setBusy] = useState<"" | "drafting" | "saving">("");
  const [error, setError] = useState("");

  const changed =
    title !== (post?.title ?? "") || excerpt !== (post?.excerpt ?? "") || content !== (post?.content ?? "") || topic !== "";

  const close = () => {
    if (busy) return;
    if (changed && !confirm("Close without saving? What you typed will be lost.")) return;
    onClose();
  };

  const draft = async () => {
    if ((title || content) && !confirm("Replace what's in the boxes with a new draft?")) return;
    setBusy("drafting");
    setError("");
    try {
      const result = await generateBlogDraft({ topic, category: categories.find((c) => c.id === categoryId)?.name });
      if (result.data) {
        setTitle(result.data.title);
        setExcerpt(result.data.excerpt);
        setContent(result.data.content);
        setFromAi(true);
      } else {
        setError(result.error ?? "That didn't work. Try again.");
      }
    } catch {
      setError("That didn't work. Check your connection and try again.");
    }
    setBusy("");
  };

  const save = async () => {
    if (!title.trim() || !content.trim()) {
      setError("Add a title and some words before saving.");
      return;
    }
    setBusy("saving");
    setError("");
    try {
      const result = post
        ? await updateBlogPost(post.id, {
            title: title.trim(),
            excerpt: excerpt.trim() || null,
            content,
            category_id: categoryId || null,
          })
        : await createBlogPost({
            title: title.trim(),
            slug: slugFrom(title) || `post-${Date.now()}`,
            excerpt: excerpt.trim(),
            content,
            categoryId: categoryId || undefined,
            status: "draft",
            aiGenerated: fromAi,
          });
      if (result.success && result.data) {
        onSaved(result.data);
        return;
      }
      setError(
        result.error?.includes("duplicate key")
          ? "There's already a post with that title. Change the title and save again."
          : "The post didn't save. Your words are still here, so try again."
      );
    } catch {
      setError("The post didn't save. Your words are still here, so try again.");
    }
    setBusy("");
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white ff-light">
        <DialogHeader>
          <DialogTitle>{post ? "Edit post" : withAi ? "Draft a post with AI" : "New post"}</DialogTitle>
          <DialogDescription>
            {withAi
              ? "Check every fact before you use it. Fill in anything left in [brackets]."
              : "Saved for staff only. The public can't see it."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="post-category" className="mb-2">Category (optional)</Label>
            <select id="post-category" className={box} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {withAi && (
            <div>
              <Label htmlFor="post-topic" className="mb-2">What should the post cover?</Label>
              <textarea
                id="post-topic"
                className={`${box} h-20`}
                maxLength={1000}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Example: why dads should try building a robot with their kids"
              />
              <Button className="mt-2" variant="outline" onClick={draft} disabled={busy !== "" || topic.trim().length < 8}>
                <Sparkles className="h-4 w-4 mr-2" aria-hidden />
                {busy === "drafting" ? "Writing. This can take a minute." : content ? "Write it again" : "Write a draft"}
              </Button>
            </div>
          )}

          <div>
            <Label htmlFor="post-title" className="mb-2">Title</Label>
            <Input id="post-title" value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="post-excerpt" className="mb-2">Short summary (optional)</Label>
            <textarea id="post-excerpt" className={`${box} h-16`} maxLength={400} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="post-content" className="mb-2">Post</Label>
            <textarea id="post-content" className={`${box} h-64`} value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
          <p role="alert" className="text-sm text-red-700">{error}</p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={busy !== ""}>Cancel</Button>
          <Button onClick={save} disabled={busy !== ""}>
            {busy === "saving" ? "Saving..." : post ? "Save changes" : "Save draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
