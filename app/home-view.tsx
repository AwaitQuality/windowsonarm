"use client";

import React from "react";
import { aqApi } from "@/lib/http/client";
import { useQuery } from "@tanstack/react-query";
import { useInfoQuery, usePostsQuery } from "@/lib/hooks/usePosts";
import { Info16Regular } from "@fluentui/react-icons";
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
      <section aria-labelledby="hero-heading" className="hero-wash">
        <Container className="pb-8 pt-8 sm:pb-12 sm:pt-12 lg:pt-14">
          <div className="max-w-3xl">
            <p className="type-body1 fg-brand font-semibold">
              Community-maintained compatibility list
            </p>
            <h1
              id="hero-heading"
              className="type-title2 sm:type-title1 lg:type-largetitle fg1 mt-2 text-balance"
            >
              Does it run on Windows on ARM?
            </h1>
            <p className="type-body2 fg2 mt-3 max-w-2xl text-pretty">
              Check whether your apps and games run natively, through
              emulation, or not at all on Snapdragon-powered Windows PCs —
              reported and voted on by the community.
            </p>

            <SearchField
              value={searchBox}
              onCommit={setSearchBox}
              className="mt-6 max-w-2xl"
            />

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <AddAppButton size="lg" />
              <ShareButton />
            </div>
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
              <h2 id="apps-heading" className="type-title3 fg1 truncate">
                {listTitle}
              </h2>
            </div>
            {!hasNoFilters && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>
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

          <p className="type-caption1 fg3 flex items-start gap-1.5">
            <Info16Regular className="shrink-0" aria-hidden />
            <span>
              Statuses come from the community and may be out of date. Tried an
              app? Open it and vote on its status, or{" "}
              <a
                href={LINKS.reportIssue}
                target="_blank"
                rel="noopener noreferrer"
                className="fluent-link"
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
