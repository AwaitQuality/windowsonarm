import React from "react";
import { Card } from "@fluentui/react-components";

interface StatCardProps {
  title: string;
  icon: React.ReactNode;
  /** Wraps the icon in a tinted square, e.g. "bg-indigo-500/10". */
  iconBackground?: string;
  children: React.ReactNode;
}

/** Shared header/surface for every card on the statistics dashboard. */
export function StatCard({
  title,
  icon,
  iconBackground,
  children,
}: StatCardProps) {
  return (
    <Card className="h-full !rounded-2xl !p-5 sm:!p-6" appearance="filled-alternative">
      <div className="flex items-center gap-3 mb-4">
        {iconBackground ? (
          <div className={`p-2 rounded-lg ${iconBackground}`}>{icon}</div>
        ) : (
          icon
        )}
        <h2 className="text-lg font-semibold tracking-tight text-white sm:text-xl">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

/** Fixed-height box so a chart swapping in does not shift the grid. */
export function ChartFrame({ children }: { children: React.ReactNode }) {
  return <div className="h-[300px] w-full">{children}</div>;
}

/**
 * Stands in for a chart card while recharts is being fetched. Matches the real
 * card's height so the dashboard layout is stable.
 */
export function ChartCardSkeleton({ title }: { title: string }) {
  return (
    <Card className="h-full !rounded-2xl !p-5 sm:!p-6" appearance="filled-alternative">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold tracking-tight text-white sm:text-xl">{title}</h2>
      </div>
      <div className="h-[300px] w-full rounded bg-neutral-200/40 dark:bg-neutral-700/30 animate-pulse" />
    </Card>
  );
}
