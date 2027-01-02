export const dynamic = "force-dynamic";

import { Edit, CheckCircle } from "lucide-react";
import { RecordError } from "@/components/admin/record-page";
import { getBlogPosts, getBlogCategories, getBlogStats } from "@/lib/actions/blog";
import { BlogPostsView } from "./blog-posts-view";

export const metadata = { title: "Blog drafts" };

export default async function BlogManagerPage() {
  // Fetch data in parallel
  const [postsResult, categoriesResult, statsResult] = await Promise.all([
    getBlogPosts(),
    getBlogCategories(),
    getBlogStats(),
  ]);

  const posts = postsResult.data?.posts || [];
  const categories = categoriesResult.data || [];
  // Null when the numbers couldn't be read, so they never show as 0.
  const stats = statsResult.success ? statsResult.data ?? null : null;

  return (
    <div className="space-y-6">
      <BlogPostsView initialPosts={posts} categories={categories}>
        {(!postsResult.success || !stats) && (
          <RecordError>The posts didn&apos;t load. Refresh the page to try again. Don&apos;t read the list below as empty.</RecordError>
        )}
        {/* Stats */}
        <div className="grid max-w-xl grid-cols-2 gap-4">
          {[
            {
              label: "Marked ready",
              value: stats ? stats.published : "–",
              icon: CheckCircle,
              color: "text-green-600",
              bg: "bg-green-50",
            },
            {
              label: "Drafts",
              value: stats ? stats.drafts : "–",
              icon: Edit,
              color: "text-gray-600",
              bg: "bg-gray-50",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white ff-light rounded-xl p-4 border border-[#CBD2E3]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-[var(--ff-subtle)]">{stat.label}</p>
                  <p className="text-2xl font-bold text-[#0F1E45] mt-1">{stat.value}</p>
                </div>
                <div className={`p-2 rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </BlogPostsView>
    </div>
  );
}
