export const dynamic = "force-dynamic";

import {
  Eye,
  Edit,
  Clock,
  CheckCircle,
} from "lucide-react";
import { getBlogPosts, getBlogCategories, getBlogStats } from "@/lib/actions/blog";
import { BlogPostsView } from "./blog-posts-view";

export default async function BlogManagerPage() {
  // Fetch data in parallel
  const [postsResult, categoriesResult, statsResult] = await Promise.all([
    getBlogPosts(),
    getBlogCategories(),
    getBlogStats(),
  ]);

  const posts = postsResult.data?.posts || [];
  const categories = categoriesResult.data || [];
  const stats = statsResult.data || {
    published: 0,
    drafts: 0,
    scheduled: 0,
    totalViews: 0,
  };

  return (
    <div className="space-y-6">
      <BlogPostsView initialPosts={posts} categories={categories}>
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Published",
              value: stats.published,
              icon: CheckCircle,
              color: "text-green-600",
              bg: "bg-green-50",
            },
            {
              label: "Drafts",
              value: stats.drafts,
              icon: Edit,
              color: "text-gray-600",
              bg: "bg-gray-50",
            },
            {
              label: "Scheduled",
              value: stats.scheduled,
              icon: Clock,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              label: "Total Views",
              value: stats.totalViews.toLocaleString(),
              icon: Eye,
              color: "text-[var(--ff-accent)]",
              bg: "bg-[#FEF4E2] ff-light",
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
