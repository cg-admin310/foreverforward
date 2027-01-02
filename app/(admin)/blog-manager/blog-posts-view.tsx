"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  Edit,
  Trash2,
  Calendar,
  Sparkles,
  Send,
  Plus,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BlogPost, BlogCategory } from "@/types/database";
import { PostEditor } from "./post-editor";
import { toast } from "sonner";
import { deleteBlogPost, updateBlogPost } from "@/lib/actions/blog";

interface BlogPostsViewProps {
  initialPosts: BlogPost[];
  categories: BlogCategory[];
  /** The counts, shown under the heading. */
  children?: React.ReactNode;
}

export function BlogPostsView({ initialPosts, categories, children }: BlogPostsViewProps) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState<{ post?: BlogPost; withAi?: boolean } | null>(null);

  const filteredPosts = posts.filter((post) => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || post.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || post.category_id === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published":
        return "bg-green-100 text-green-700";
      case "draft":
        return "bg-gray-100 text-gray-700";
      case "scheduled":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return "Uncategorized";
    const category = categories.find((c) => c.id === categoryId);
    return category?.name || "Uncategorized";
  };

  const handlePublishPost = async (postId: string) => {
    try {
      const result = await updateBlogPost(postId, { status: "published" });
      if (result.success && result.data) {
        setPosts(posts.map((p) => (p.id === postId ? result.data! : p)));
        toast.success("Marked ready. The public blog is off, so nobody outside staff can see it.");
      } else {
        toast.error("That didn't save. The post is still a draft. Try again.");
      }
    } catch {
      toast.error("That didn't go through. Check your connection and try again.");
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Are you sure you want to delete this post?")) return;

    try {
      const result = await deleteBlogPost(postId);
      if (result.success) {
        setPosts(posts.filter((p) => p.id !== postId));
      } else {
        toast.error("That wasn't deleted. The post is still here. Try again.");
      }
    } catch {
      toast.error("That didn't go through. Check your connection and try again.");
    }
  };

  const handleSaved = (saved: BlogPost) => {
    setPosts((now) => (now.some((p) => p.id === saved.id) ? now.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...now]));
    setEditing(null);
    router.refresh();
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Blog drafts</h1>
          <p className="text-[var(--ff-muted)]">
            The public blog is turned off, so posts are saved here for staff only.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setEditing({ withAi: true })}>
            <Sparkles className="h-4 w-4 mr-2" />
            Draft with AI
          </Button>
          <Button onClick={() => setEditing({})}>
            <Plus className="h-4 w-4 mr-2" />
            New Post
          </Button>
        </div>
      </div>

      {children}

      {/* Filters */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ff-subtle)]" />
            <Input
              placeholder="Search posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {["all", "published", "draft", "scheduled"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
                  statusFilter === status
                    ? "bg-[#F2A93B] text-[#0F1E45]"
                    : "bg-white ff-light text-[var(--ff-muted)] border border-[#CBD2E3] hover:border-[#F2A93B]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-[#CBD2E3]">
            <button
              onClick={() => setCategoryFilter("all")}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                categoryFilter === "all"
                  ? "bg-[#2B4C9B] text-white"
                  : "bg-[#F5F7FC] ff-light text-[var(--ff-muted)] hover:bg-[#E8EEFB]"
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setCategoryFilter(category.id)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  categoryFilter === category.id
                    ? "bg-[#2B4C9B] text-white"
                    : "bg-[#F5F7FC] ff-light text-[var(--ff-muted)] hover:bg-[#E8EEFB]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Posts List */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] overflow-hidden">
        {filteredPosts.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-[var(--ff-subtle)]" />
            <h3 className="text-lg font-semibold text-[#0F1E45] mb-2">
              {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                ? "No posts found"
                : "No blog posts yet"}
            </h3>
            <p className="text-[var(--ff-subtle)]">
              {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                ? "Try adjusting your filters or search query"
                : "Create your first blog post to get started"}
            </p>
            <Button
              className="mt-4"
              onClick={() => setEditing({})}
            >
              <Plus className="h-4 w-4 mr-2" />
              New Post
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-[#F5F7FC] ff-light border-b border-[#CBD2E3]">
                  <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">Post</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">Category</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">Views</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">Date</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPosts.map((post) => (
                  <motion.tr
                    key={post.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b border-[#CBD2E3] hover:bg-[#F5F7FC]"
                  >
                    <td className="px-4 py-4">
                      <div className="max-w-md">
                        <p className="font-medium text-sm text-[#0F1E45] line-clamp-1">{post.title}</p>
                        <p className="text-xs text-[var(--ff-subtle)] line-clamp-1 mt-1">{post.excerpt}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {post.ai_generated && (
                            <span className="text-xs text-[var(--ff-accent)] flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              AI
                            </span>
                          )}
                          <span className="text-xs text-[var(--ff-subtle)]">
                            {post.read_time_minutes} min read
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="px-2 py-1 bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-xs font-medium rounded-full">
                        {getCategoryName(post.category_id)}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${getStatusColor(post.status)}`}>
                        {post.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-[var(--ff-muted)]">{(post.views || 0).toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-[var(--ff-subtle)]">
                        {post.status === "scheduled" && post.scheduled_for ? (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(post.scheduled_for).toLocaleDateString()}
                          </div>
                        ) : post.published_at ? (
                          new Date(post.published_at).toLocaleDateString()
                        ) : (
                          new Date(post.created_at).toLocaleDateString()
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        <button
                          aria-label={`Edit ${post.title}`}
                          onClick={() => setEditing({ post })}
                          className="p-2 rounded-lg hover:bg-[#ECEFF7] transition-colors"
                        >
                          <Edit className="h-4 w-4 text-[var(--ff-subtle)]" />
                        </button>
                        {post.status === "draft" && (
                          <button
                            aria-label={`Mark ${post.title} published`}
                            onClick={() => handlePublishPost(post.id)}
                            className="p-2 rounded-lg hover:bg-green-50 transition-colors"
                          >
                            <Send className="h-4 w-4 text-green-600" />
                          </button>
                        )}
                        <button
                          aria-label={`Delete ${post.title}`}
                          onClick={() => handleDeletePost(post.id)}
                          className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <PostEditor
          post={editing.post}
          withAi={editing.withAi}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
