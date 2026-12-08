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
        "group surface surface-interactive fluent-focus flex h-full flex-col overflow-hidden",
        className,
      )}
    >
      <div className="aspect-[16/9] w-full overflow-hidden" style={{ backgroundColor: "var(--colorNeutralBackground3)" }}>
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
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full" style={{ backgroundColor: "var(--colorBrandBackground2)" }} />
        )}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="type-caption1 fg3">
          <time dateTime={dayjs(post.created_at).toISOString()}>
            {dayjs(post.created_at).format("MMM D, YYYY")}
          </time>
          {" · "}
          {post.author?.username || "Anonymous"}
        </p>
        <h3 className="type-subtitle2 fg1 mt-1 line-clamp-2 group-hover:underline">
          {post.title}
        </h3>
        <p className="type-body1 fg2 mt-1 line-clamp-2">
          {excerpt}
        </p>
      </div>
    </Link>
  );
};
