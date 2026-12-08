"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import dayjs from "dayjs";
import { ArrowRight, ChevronUp, Loader2, SearchX, Star } from "lucide-react";
import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { Post } from "@/lib/generated/prisma/client";
import { useToast } from "@/lib/hooks/useToast";
import { FullPost } from "@/lib/types/prisma/prisma-types";
import type { PostsResponse } from "@/lib/backend/posts";
import { aqApi } from "@/lib/http/client";
import type { UpvoteRequest } from "@/app/api/v1/posts/upvote/route";
import { StatusBadge } from "@/components/ui/status-badge";
import { AddAppButton } from "@/components/site/add-app-button";
import { absoluteUrl, signInHref } from "@/lib/auth-links";
import { cn } from "@/lib/utils";

const GoogleAdsense = dynamic(() => import("@/components/google-adsense"), {
  ssr: false,
});

/** Pages loaded on scroll before switching to an explicit "Load more". */
const AUTO_LOAD_PAGES = 3;
/** Where the in-feed ad sits: after a few real results, not above them. */
const AD_AFTER_ROW = 5;

const PROMOTE_HREF =
  "mailto:dejan@thearcadia.xyz?subject=Feature%20Request%20for%20Windows%20on%20ARM&body=I%20would%20like%20to%20feature%20my%20app%20on%20Windows%20on%20ARM.";

/* Column widths, shared by the header row and every app row. */
const COL = {
  status: "hidden w-44 shrink-0 sm:block",
  category: "hidden w-36 shrink-0 lg:block",
  author: "hidden w-40 shrink-0 xl:flex",
  updated: "hidden w-28 shrink-0 text-right lg:block",
  votes: "w-12 shrink-0",
};

function AppIcon({ post }: { post: FullPost }) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const initial = post.title.trim().charAt(0).toUpperCase();

  // An image that failed before hydration never fires onError for React.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  if (post.icon_url && !failed) {
    return (
      <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/[0.06] p-1.5 ring-1 ring-inset ring-white/[0.06]">
        <img
          src={post.icon_url}
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          alt=""
          ref={imgRef}
          onError={() => setFailed(true)}
          className="h-8 w-8 object-contain"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-neutral-700 to-neutral-800 text-base font-semibold text-neutral-200 ring-1 ring-inset ring-white/[0.06]"
    >
      {initial}
    </span>
  );
}

function Author({ post }: { post: FullPost }) {
  const name = post.user?.username || "Anonymous";
  return (
    <span className={cn(COL.author, "min-w-0 items-center gap-2 text-sm text-neutral-400")}>
      {post.user?.imageUrl ? (
        <img
          src={post.user.imageUrl}
          alt=""
          width={24}
          height={24}
          loading="lazy"
          decoding="async"
          className="h-6 w-6 shrink-0 rounded-full"
        />
      ) : (
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-semibold text-neutral-300">
          {name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="truncate">{name}</span>
    </span>
  );
}

interface AppRowProps {
  post: FullPost;
  onUpvote: (post: FullPost) => void;
}

/**
 * One app. The title is a real link whose ::after is stretched across the row,
 * so the whole row is clickable while keyboard focus, middle-click and "open in
 * new tab" behave like the plain link it is. The upvote button sits above it.
 */
function AppRow({ post, onUpvote }: AppRowProps) {
  const status = post.effective_status ?? post.status;
  const upvotes = post._count?.upvotes ?? 0;

  return (
    <li className="group relative flex items-center gap-3 px-3 py-3 transition-colors hover:bg-white/[0.035] sm:gap-4 sm:px-5">
      <AppIcon post={post} />

      <div className="min-w-0 flex-1">
        <Link
          href={`/${post.id}`}
          // 40 rows per page: viewport prefetching would fire up to 40 Worker
          // requests per homepage visit, each a full render on the free plan.
          prefetch={false}
          className="block truncate text-[15px] font-medium text-white outline-none after:absolute after:inset-0 after:content-[''] group-hover:text-blue-300 focus-visible:underline"
        >
          {post.title}
        </Link>
        <div className="mt-1 flex min-w-0 items-center gap-2">
          <StatusBadge
            status={status}
            size="sm"
            communityVoted={post.community_voted}
            className="relative z-10 sm:hidden"
          />
          <span className="truncate text-[13px] text-neutral-400">
            {post.company?.trim()}
          </span>
        </div>
      </div>

      <span className={COL.status}>
        <StatusBadge
          status={status}
          communityVoted={post.community_voted}
          className="relative z-10"
        />
      </span>
      <span className={cn(COL.category, "truncate text-sm text-neutral-400")}>
        {post.category?.name}
      </span>
      <Author post={post} />
      <span className={cn(COL.updated, "text-sm tabular-nums text-neutral-500")}>
        {dayjs(post.updated_at).format("MMM D, YYYY")}
      </span>

      <button
        type="button"
        aria-pressed={post.userUpvoted}
        aria-label={
          post.userUpvoted
            ? `Remove your upvote from ${post.title} (${upvotes})`
            : `Upvote ${post.title} (${upvotes})`
        }
        title={post.userUpvoted ? "Remove upvote" : "Upvote"}
        onClick={() => onUpvote(post)}
        className={cn(
          COL.votes,
          "relative z-10 flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-400",
          post.userUpvoted
            ? "border-blue-400/50 bg-blue-500/15 text-blue-300"
            : "border-white/10 text-neutral-400 hover:border-white/25 hover:bg-white/[0.06] hover:text-white",
        )}
      >
        <ChevronUp size={18} strokeWidth={2.5} aria-hidden />
        {upvotes}
      </button>
    </li>
  );
}

function SkeletonRows({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} aria-hidden className="flex items-center gap-4 px-3 py-3 sm:px-5">
          <span className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-white/[0.06]" />
          <span className="flex-1 space-y-2">
            <span className="block h-4 w-2/5 animate-pulse rounded bg-white/[0.06]" />
            <span className="block h-3 w-1/4 animate-pulse rounded bg-white/[0.04]" />
          </span>
          <span className="hidden h-7 w-28 animate-pulse rounded-full bg-white/[0.05] sm:block" />
          <span className="h-12 w-12 animate-pulse rounded-xl bg-white/[0.04]" />
        </li>
      ))}
    </>
  );
}

interface AppListProps {
  query: UseInfiniteQueryResult<InfiniteData<PostsResponse>, Error>;
  search: string;
  hasFilters: boolean;
  onClearFilters: () => void;
}

export default function AppList({
  query,
  search,
  hasFilters,
  onClearFilters,
}: AppListProps) {
  const {
    data,
    isPending,
    isError,
    isFetchingNextPage,
    isPlaceholderData,
    fetchNextPage,
    hasNextPage,
    refetch,
  } = query;

  const { notify } = useToast();
  const { isLoaded, isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const posts = useMemo(
    () => data?.pages.flatMap((page) => page.posts) ?? [],
    [data],
  );
  const pagesLoaded = data?.pages.length ?? 0;
  const autoLoad = hasNextPage && pagesLoaded < AUTO_LOAD_PAGES;

  // Infinite scroll for the first few pages, then an explicit button so the
  // footer stays reachable. A sentinel avoids reading layout on every scroll.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !autoLoad) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "400px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [autoLoad, isFetchingNextPage, fetchNextPage]);

  const toggleUpvoteInCache = useCallback(
    (postId: string) => {
      queryClient.setQueriesData<InfiniteData<PostsResponse>>(
        { queryKey: ["posts"] },
        (current) => {
          if (!current) return current;
          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              posts: page.posts.map((p) =>
                p.id === postId
                  ? {
                      ...p,
                      userUpvoted: !p.userUpvoted,
                      _count: {
                        ...p._count,
                        upvotes: p._count.upvotes + (p.userUpvoted ? -1 : 1),
                      },
                    }
                  : p,
              ),
            })),
          };
        },
      );
    },
    [queryClient],
  );

  const { mutate: upvote } = useMutation({
    mutationFn: async (post: FullPost) => {
      const response = await aqApi.post<Post, UpvoteRequest>(
        "/api/v1/posts/upvote",
        { postId: post.id },
      );
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    onMutate: async (post: FullPost) => {
      await queryClient.cancelQueries({ queryKey: ["posts"] });
      toggleUpvoteInCache(post.id);
      return { postId: post.id };
    },
    onError: (error: Error, post: FullPost) => {
      // Roll the optimistic flip back.
      toggleUpvoteInCache(post.id);
      notify("Failed to upvote", error.message, "error");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  const onUpvote = useCallback(
    (post: FullPost) => {
      if (isLoaded && !isSignedIn) {
        window.location.assign(signInHref(absoluteUrl("/")));
        return;
      }
      upvote(post);
    },
    [isLoaded, isSignedIn, upvote],
  );

  if (isError && posts.length === 0) {
    return (
      <div className="surface flex flex-col items-center gap-3 px-6 py-14 text-center">
        <p className="font-medium text-white">We couldn&apos;t load the apps.</p>
        <p className="text-sm text-neutral-400">
          Check your connection and try again.
        </p>
        <button type="button" className="btn btn-secondary mt-2" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const isEmpty = !isPending && posts.length === 0;

  return (
    <div>
      <div className="surface overflow-hidden">
        {/* Column headings, from the width where columns appear. */}
        <div
          aria-hidden
          className="hidden items-center gap-4 border-b border-white/[0.06] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 sm:flex"
        >
          <span className="w-11 shrink-0" />
          <span className="flex-1">App</span>
          <span className={COL.status}>Status</span>
          <span className={COL.category}>Category</span>
          <span className={COL.author}>Added by</span>
          <span className={COL.updated}>Updated</span>
          <span className={cn(COL.votes, "text-center")}>Votes</span>
        </div>

        {isEmpty ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/[0.06] text-neutral-400">
              <SearchX size={22} aria-hidden />
            </span>
            <p className="mt-4 text-lg font-semibold text-white">
              {search ? <>No apps match “{search}”</> : "No apps match these filters"}
            </p>
            <p className="mt-1 max-w-md text-sm text-neutral-400">
              It might not be on the list yet. Add it and the community will
              help figure out how it runs on ARM.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <AddAppButton />
              {hasFilters && (
                <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <ul
            aria-label="Apps"
            aria-busy={isPending || isPlaceholderData}
            className={cn(
              "divide-y divide-white/[0.05] transition-opacity",
              isPlaceholderData && "opacity-60",
            )}
          >
            <li className="px-3 py-2.5 sm:px-5">
              <a
                href={PROMOTE_HREF}
                className="group/promo flex items-center gap-3 rounded-xl border border-blue-400/15 bg-gradient-to-r from-blue-500/[0.08] via-indigo-500/[0.06] to-transparent px-3 py-2.5 transition-colors hover:border-blue-400/30 sm:px-4"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-500/15 text-blue-300">
                  <Star size={16} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium text-neutral-100">
                    Promote your Windows on ARM app
                  </span>
                  <span className="hidden text-neutral-400 md:inline">
                    {" "}— get featured at the top of the list and reach thousands of ARM users.
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-blue-300">
                  <span className="hidden sm:inline">Contact us</span>
                  <ArrowRight
                    size={16}
                    aria-hidden
                    className="transition-transform group-hover/promo:translate-x-0.5"
                  />
                </span>
              </a>
            </li>

            {isPending ? (
              <SkeletonRows />
            ) : (
              posts.map((post, index) => (
                <React.Fragment key={post.id}>
                  <AppRow post={post} onUpvote={onUpvote} />
                  {index === Math.min(AD_AFTER_ROW, posts.length) - 1 && (
                    <li className="px-3 py-3 sm:px-5" aria-label="Advertisement">
                      <div className="h-[120px] w-full overflow-hidden">
                        <GoogleAdsense className="h-[120px] w-full" />
                      </div>
                    </li>
                  )}
                </React.Fragment>
              ))
            )}
            {isFetchingNextPage && <SkeletonRows count={3} />}
          </ul>
        )}
      </div>

      {/* Sentinel observed for infinite scroll. */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />

      {hasNextPage && !autoLoad && !isFetchingNextPage && (
        <div className="mt-4 flex justify-center">
          <button type="button" className="btn btn-secondary" onClick={() => fetchNextPage()}>
            Load more apps
          </button>
        </div>
      )}
      {isFetchingNextPage && (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-neutral-400">
          <Loader2 size={16} className="animate-spin" aria-hidden />
          Loading more apps…
        </p>
      )}

      {!isEmpty && !isPending && (
        <div className="surface mt-6 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-semibold text-white">Can&apos;t find your app?</p>
            <p className="mt-1 text-sm text-neutral-400">
              Add it in about a minute — the community will help test it.
            </p>
          </div>
          <AddAppButton />
        </div>
      )}
    </div>
  );
}
