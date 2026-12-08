import React from "react";
import dayjs from "dayjs";
import Link from "next/link";
import type { BlogPostWithAuthor } from "@/lib/types/prisma/prisma-types";
import { cn } from "@/lib/utils";

const EXCERPT_LENGTH = 220;

/**
 * Strips markdown syntax so the excerpt can be rendered as plain text. Feeding
 * it through the real markdown renderer would pull react-markdown, remark and
 * the rehype-raw/parse5 stack into the home page bundle for a two-line preview.
 */
const toPlainText = (markdown: string): string =>
  markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/gm, " ")
    .replace(/^\s{0,3}[-*+]\s+/gm, "")
    .replace(/^\s{0,3}\d+\.\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

const truncate = (text: string, limit: number): string => {
  if (text.length <= limit) return text;

  const clipped = text.slice(0, limit);
  const lastSpace = clipped.lastIndexOf(" ");

  return `${(lastSpace > limit * 0.6 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}...`;
};

interface BlogCardProps {
  post: BlogPostWithAuthor;
  className?: string;
}

/** A news item. The whole card is the link; no separate "Read more" button. */
export const BlogCard: React.FC<BlogCardProps> = ({ post, className }) => {
  const excerpt = truncate(
    toPlainText(post.description || post.content),
    EXCERPT_LENGTH,
  );

  return (
    <Link
      href={`/blog/${post.id}`}
      prefetch={false}
      className={cn(
        "group surface flex h-full flex-col overflow-hidden outline-none transition-colors hover:border-white/15 hover:bg-white/[0.045] focus-visible:ring-2 focus-visible:ring-blue-400",
        className,
      )}
    >
      <div className="aspect-[16/9] w-full overflow-hidden bg-white/[0.04]">
        {post.image_url ? (
          // Explicit dimensions plus the aspect box reserve the space before the
          // image loads, so the card below it does not jump.
          <img
            src={post.image_url}
            alt=""
            width={640}
            height={360}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-blue-900/60 to-indigo-950/60" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-xs text-neutral-500">
          <time dateTime={dayjs(post.created_at).toISOString()}>
            {dayjs(post.created_at).format("MMM D, YYYY")}
          </time>
          {" · "}
          {post.author?.username || "Anonymous"}
        </p>
        <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-white transition-colors group-hover:text-blue-300">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-neutral-400">
          {excerpt}
        </p>
      </div>
    </Link>
  );
};
