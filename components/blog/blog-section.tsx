import React, { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown, ChevronUp } from "lucide-react";
import { BlogCard } from "@/components/blog/blog-card";
import type { BlogPostWithAuthor } from "@/lib/types/prisma/prisma-types";
import { BlogCardSkeleton } from "./blog-card-skeleton";
import { cn } from "@/lib/utils";

/**
 * Admin-only editor: react-hook-form, zod, the markdown renderer and the file
 * uploader only ever load for the handful of users who can actually post.
 */
const CreateBlogPost = dynamic(
  () =>
    import("@/components/blog/create-blog-post").then((m) => m.CreateBlogPost),
  { ssr: false },
);

interface BlogSectionProps {
  posts: BlogPostWithAuthor[];
  isAdmin: boolean;
  isLoading: boolean;
}

const POSTS_PER_ROW = 3;

/**
 * Latest news. On phones the cards scroll sideways, so news costs one row of
 * height instead of pushing the app list several screens down; on wider
 * screens they sit in a grid with a "show all" toggle.
 */
export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  isAdmin,
  isLoading,
}) => {
  const [expanded, setExpanded] = useState(false);
  const hasMorePosts = posts.length > POSTS_PER_ROW;

  if (!isLoading && posts.length === 0 && !isAdmin) return null;

  return (
    <section id="news" aria-labelledby="news-heading">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">News</p>
          <h2 id="news-heading" className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Latest from Windows on ARM
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && <CreateBlogPost />}
          {hasMorePosts && (
            <button
              type="button"
              className="btn btn-ghost hidden sm:inline-flex"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Show less" : "Show all"}
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
        </div>
      </div>

      <div className="scroll-row snap-x snap-mandatory gap-4 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: POSTS_PER_ROW }).map((_, i) => (
              <BlogCardSkeleton
                key={i}
                className="w-[78%] shrink-0 snap-start sm:w-auto"
              />
            ))
          : posts.map((post, index) => (
              <BlogCard
                key={post.id}
                post={post}
                className={cn(
                  "w-[78%] max-w-[22rem] shrink-0 snap-start sm:w-auto sm:max-w-none",
                  index >= POSTS_PER_ROW && !expanded && "sm:hidden",
                  // Two columns on tablets: keep the grid even.
                  index === POSTS_PER_ROW - 1 && !expanded && "sm:hidden lg:flex",
                )}
              />
            ))}
      </div>
    </section>
  );
};
