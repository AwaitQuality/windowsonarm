"use client";

import React, { useMemo } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Grid16Regular } from "@fluentui/react-icons";
import { InfoResponse } from "@/lib/backend/response/info/InfoResponse";
import { FluentIcon } from "@/lib/hooks/useFluentIcon";
import { cn } from "@/lib/utils";

interface FiltersProps {
  query: UseQueryResult<InfoResponse>;
  selectedStatus: number | null;
  selectedCategory: string | null;
  setSelectedStatus: (status: number | null) => void;
  setSelectedCategory: (category: string | null) => void;
}

const formatPercent = (value: number) =>
  value >= 10 ? `${Math.round(value)}%` : `${value.toFixed(1).replace(/\.0$/, "")}%`;

function FilterRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 md:grid-cols-[5.5rem_1fr] md:items-start">
      <p className="type-body1 fg2 font-semibold md:pt-1.5">
        {label}
      </p>
      <div className="scroll-row md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        {children}
      </div>
    </div>
  );
}

function FiltersSkeleton() {
  return (
    <div aria-label="Loading filters" className="space-y-4">
      <div className="skeleton h-1 w-full rounded-full" />
      {[0, 1].map((row) => (
        <div key={row} className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="skeleton h-8 w-24 shrink-0 rounded-full"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Status and category filters as chips.
 *
 * Replaces a tab strip that only existed above 1300px (and a bare <select>
 * below it) plus a percentage bar whose labels overflowed on tablets. Chips
 * work the same at every width: they wrap on wide screens and scroll sideways
 * on phones.
 */
export function Filters({
  query,
  selectedStatus,
  selectedCategory,
  setSelectedStatus,
  setSelectedCategory,
}: FiltersProps) {
  const { data: info, isError, isPending, refetch } = query;

  const statuses = useMemo(
    () =>
      [...(info?.status ?? [])]
        .filter((status) => status.percentage > 0 || status.id === selectedStatus)
        .sort((a, b) => a.index - b.index),
    [info?.status, selectedStatus],
  );

  // `sort` mutates, and `info.categories` is the array react-query has cached,
  // so it has to be copied before sorting.
  const categories = useMemo(
    () => [...(info?.categories ?? [])].sort((a, b) => a.index - b.index),
    [info?.categories],
  );

  if (isError) {
    return (
      <div className="surface type-body1 flex flex-wrap items-center justify-between gap-3 p-4">
        <span className="fg2">
          Filters couldn&apos;t load. The list below still works.
        </span>
        <button type="button" className="btn btn-secondary" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  if (isPending || !info) return <FiltersSkeleton />;

  return (
    <div className="space-y-4">
      {/* Share of the whole list per status: context for the chips below. */}
      <div
        aria-hidden
        className="flex h-1 w-full gap-0.5 overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--colorNeutralBackground1Hover)" }}
      >
        {statuses.map((status) => (
          <span
            key={status.id}
            className={cn(
              "h-full transition-opacity duration-200 first:rounded-l-full last:rounded-r-full",
              selectedStatus !== null && selectedStatus !== status.id && "opacity-25",
            )}
            style={{ width: `${status.percentage}%`, backgroundColor: status.color }}
          />
        ))}
      </div>

      <FilterRow label="Status">
        <button
          type="button"
          className="chip"
          aria-pressed={selectedStatus === null}
          onClick={() => setSelectedStatus(null)}
        >
          All
        </button>
        {statuses.map((status) => (
          <button
            key={status.id}
            type="button"
            className="chip"
            aria-pressed={selectedStatus === status.id}
            title={status.text}
            onClick={() =>
              setSelectedStatus(selectedStatus === status.id ? null : status.id)
            }
          >
            <span
              aria-hidden
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: status.color }}
            />
            {status.name}
            <span className="type-caption1 fg3 tabular-nums">
              {formatPercent(status.percentage)}
            </span>
          </button>
        ))}
      </FilterRow>

      <FilterRow label="Category">
        <button
          type="button"
          className="chip"
          aria-pressed={selectedCategory === null}
          onClick={() => setSelectedCategory(null)}
        >
          <Grid16Regular aria-hidden className="fg2" />
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className="chip"
            aria-pressed={selectedCategory === category.id}
            onClick={() =>
              setSelectedCategory(
                selectedCategory === category.id ? null : category.id,
              )
            }
          >
            <span aria-hidden className="fg2 inline-flex text-[16px]">
              <FluentIcon name={category.icon} />
            </span>
            {category.name}
          </button>
        ))}
      </FilterRow>
    </div>
  );
}
