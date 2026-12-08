"use client";

import React from "react";
import { aqApi } from "@/lib/http/client";
import { useQuery } from "@tanstack/react-query";
import { useInfoQuery, usePostsQuery } from "@/lib/hooks/usePosts";
import { Info } from "lucide-react";
import { Container } from "@/components/ui/container";
import ShareButton from "@/components/share-button";
import AppList from "@/components/home/app-list";
import { Filters } from "@/components/home/filters";
import { SearchField } from "@/components/home/search-field";
import { HowToHelp } from "@/components/home/how-to-help";
import { AddAppButton } from "@/components/site/add-app-button";
import { LINKS } from "@/components/site/links";
import { InfoResponse } from "@/lib/backend/response/info/InfoResponse";
import type { BlogPostWithAuthor } from "@/lib/types/prisma/prisma-types";
import type { PostsResponse } from "@/lib/backend/posts";
import { useQueryStates, parseAsString } from "nuqs";
import { useUser } from "@clerk/nextjs";
import { BlogSection } from "@/components/blog/blog-section";

interface HomeViewProps {
  /** Rendered on the server so the client does not refetch it on mount. */
  initialInfo: InfoResponse;
  initialPosts: PostsResponse;
  initialBlogPosts: BlogPostWithAuthor[];
}

export default function HomeView({
  initialInfo,
  initialPosts,
  initialBlogPosts,
}: HomeViewProps) {
  const [{ category, status, search }, setQueryStates] = useQueryStates({
    category: parseAsString.withDefault(""),
    status: parseAsString.withDefault(""),
    search: parseAsString.withDefault(""),
  });

  const selectedCategory = category || null;
  const selectedStatus = status ? parseInt(status) : null;
  const searchBox = search || "";

  const hasNoFilters =
    selectedCategory === null && selectedStatus === null && searchBox === "";

  const { user } = useUser();
  const isAdmin = user?.publicMetadata?.role === "admin";

  const infoQuery = useInfoQuery(selectedStatus, initialInfo);
  const info = infoQuery.data;

  const query = usePostsQuery(
    {
      category: selectedCategory,
      status: selectedStatus,
      search: searchBox,
    },
    // Only the unfiltered first page matches what the server rendered; any
    // filter in the URL is a different query key and must be fetched.
    hasNoFilters ? initialPosts : undefined
  );

  const { data: blogPosts = [], isPending: blogLoading } = useQuery<
    BlogPostWithAuthor[]
  >({
    queryKey: ["blog-posts"],
    initialData: initialBlogPosts,
    queryFn: async () => {
      const response = await aqApi.get<BlogPostWithAuthor[]>("/api/v1/blog");
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5,
  });

  // Helper functions to update URL state
  const setSelectedCategory = (newCategory: string | null) => {
    setQueryStates({ category: newCategory || "" });
  };

  const setSelectedStatus = (newStatus: number | null) => {
    setQueryStates({ status: newStatus?.toString() || "" });
  };

  const setSearchBox = (newSearch: string) => {
    setQueryStates({ search: newSearch });
  };

  const clearFilters = () =>
    setQueryStates({ category: "", status: "", search: "" });

  const activeCategory = info?.categories.find((c) => c.id === selectedCategory);
  const activeStatus = info?.status.find((s) => s.id === selectedStatus);
  const listTitle = searchBox
    ? `Results for “${searchBox}”`
    : activeCategory || activeStatus
      ? [activeStatus?.name, activeCategory?.name].filter(Boolean).join(" · ")
      : "All apps & games";

  return (
    <>
      <section className="relative isolate overflow-hidden">
        {/* Soft glow behind the hero; purely decorative. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-40 -z-10 mx-auto h-[28rem] max-w-4xl rounded-full bg-gradient-to-br from-blue-600/25 via-indigo-600/15 to-transparent blur-3xl"
        />
        <Container className="pb-10 pt-10 text-center sm:pb-14 sm:pt-16">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-neutral-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
            Community-maintained compatibility list
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-balance text-[2rem] font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Does it run on{" "}
            <span className="bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
              Windows on ARM
            </span>
            ?
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-7 text-neutral-400 sm:text-lg">
            Check whether your apps and games run natively, through emulation,
            or not at all on Snapdragon-powered Windows PCs — tested and voted
            on by the community.
          </p>

          <SearchField
            value={searchBox}
            onCommit={setSearchBox}
            className="mx-auto mt-8 max-w-2xl"
          />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <AddAppButton size="lg" />
            <ShareButton />
          </div>
        </Container>
      </section>

      <Container className="space-y-12 sm:space-y-16">
        {hasNoFilters && (
          <>
            <HowToHelp />
            <BlogSection posts={blogPosts} isAdmin={isAdmin} isLoading={blogLoading} />
          </>
        )}

        <section id="apps" aria-labelledby="apps-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Compatibility list</p>
              <h2
                id="apps-heading"
                className="mt-1 truncate text-xl font-semibold tracking-tight text-white sm:text-2xl"
              >
                {listTitle}
              </h2>
            </div>
            {!hasNoFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          <Filters
            query={infoQuery}
            selectedStatus={selectedStatus}
            selectedCategory={selectedCategory}
            setSelectedStatus={setSelectedStatus}
            setSelectedCategory={setSelectedCategory}
          />

          <p className="flex items-start gap-2 text-[13px] leading-5 text-neutral-500">
            <Info size={15} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              Statuses come from the community and may be out of date. Tried an
              app? Open it and vote on its status, or{" "}
              <a
                href={LINKS.reportIssue}
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-300 underline decoration-white/20 underline-offset-2 hover:text-white"
              >
                report wrong info
              </a>
              .
            </span>
          </p>

          <AppList
            query={query}
            search={searchBox}
            hasFilters={!hasNoFilters}
            onClearFilters={clearFilters}
          />
        </section>
      </Container>
    </>
  );
}
