"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import dayjs from "dayjs";
import {
  ArrowRight16Regular,
  ChevronUp20Regular,
  DocumentSearch24Regular,
  Star20Regular,
} from "@fluentui/react-icons";
import { Spinner } from "@fluentui/react-components";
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
      <span className="app-tile grid h-10 w-10 shrink-0 place-items-center overflow-hidden p-1">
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
      className="app-tile type-subtitle2 fg2 grid h-10 w-10 shrink-0 place-items-center"
    >
      {initial}
    </span>
  );
}

function Author({ post }: { post: FullPost }) {
  const name = post.user?.username || "Anonymous";
  return (
    <span className={cn(COL.author, "type-body1 fg2 min-w-0 items-center gap-2")}>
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
        <span className="fg2 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold"
          style={{ backgroundColor: "var(--colorNeutralBackground1Hover)" }}>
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
    <li className="list-row group relative flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4">
      <AppIcon post={post} />

      <div className="min-w-0 flex-1">
        <Link
          href={`/${post.id}`}
          // 40 rows per page: viewport prefetching would fire up to 40 Worker
          // requests per homepage visit, each a full render on the free plan.
          prefetch={false}
          className="type-body1 fg1 block truncate font-semibold outline-none after:absolute after:inset-0 after:rounded after:content-[''] group-hover:underline focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[var(--colorStrokeFocus2)]"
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
          <span className="type-caption1 fg3 truncate">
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
      <span className={cn(COL.category, "type-body1 fg2 truncate")}>
        {post.category?.name}
      </span>
      <Author post={post} />
      <span className={cn(COL.updated, "type-body1 fg3 tabular-nums")}>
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
          "vote-btn fluent-focus relative z-10",
        )}
      >
        <ChevronUp20Regular aria-hidden />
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
          <span className="skeleton h-10 w-10 shrink-0 rounded" />
          <span className="flex-1 space-y-2">
            <span className="skeleton block h-4 w-2/5 rounded" />
            <span className="skeleton block h-3 w-1/4 rounded opacity-60" />
          </span>
          <span className="skeleton hidden h-6 w-28 rounded-full sm:block" />
          <span className="skeleton h-12 w-12 rounded opacity-60" />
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
        <p className="type-subtitle2 fg1">We couldn&apos;t load the apps.</p>
        <p className="type-body1 fg2">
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
          className="hairline type-body1 fg2 hidden items-center gap-4 border-b px-4 py-2 font-semibold sm:flex"
        >
          <span className="w-10 shrink-0" />
          <span className="flex-1">App</span>
          <span className={COL.status}>Status</span>
          <span className={COL.category}>Category</span>
          <span className={COL.author}>Added by</span>
          <span className={COL.updated}>Updated</span>
          <span className={cn(COL.votes, "text-center")}>Votes</span>
        </div>

        {isEmpty ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="fg3 grid place-items-center text-[48px]">
              <DocumentSearch24Regular aria-hidden />
            </span>
            <p className="type-subtitle1 fg1 mt-3">
              {search ? <>No apps match “{search}”</> : "No apps match these filters"}
            </p>
            <p className="type-body1 fg2 mt-1 max-w-md">
              It might not be on the list yet. If you know how it runs on ARM,
              add it and it goes live straight away.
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
              "list-divide transition-opacity",
              isPlaceholderData && "opacity-60",
            )}
          >
            <li className="px-3 py-2 sm:px-4">
              <a
                href={PROMOTE_HREF}
                className="promo-banner fluent-focus flex items-center gap-3 px-3 py-2"
              >
                <span className="fg-brand grid shrink-0 place-items-center text-[20px]">
                  <Star20Regular aria-hidden />
                </span>
                <span className="type-body1 min-w-0 flex-1">
                  <span className="fg1 font-semibold">
                    Promote your Windows on ARM app
                  </span>
                  <span className="fg2 hidden md:inline">
                    {" "}— get featured at the top of the list and reach thousands of ARM users.
                  </span>
                </span>
                <span className="type-body1 fg-brand flex shrink-0 items-center gap-1 font-semibold">
                  <span className="hidden sm:inline">Contact us</span>
                  <ArrowRight16Regular aria-hidden />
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
        <p className="type-body1 fg2 mt-4 flex items-center justify-center gap-2">
          <Spinner size="extra-tiny" aria-hidden />
          Loading more apps…
        </p>
      )}

      {!isEmpty && !isPending && (
        <div className="surface mt-6 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="type-subtitle2 fg1">Can&apos;t find your app?</p>
            <p className="type-body1 fg2 mt-1">
              Add it in about a minute. You just need to know how it runs on ARM.
            </p>
          </div>
          <AddAppButton />
        </div>
      )}
    </div>
  );
}
