import React from "react";
import { cn } from "@/lib/utils";

export const BlogCardSkeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn("surface flex flex-col overflow-hidden", className)}>
    <div className="aspect-[16/9] w-full animate-pulse bg-white/[0.05]" />
    <div className="space-y-3 p-5">
      <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.05]" />
      <div className="h-4 w-4/5 animate-pulse rounded bg-white/[0.07]" />
      <div className="h-3 w-full animate-pulse rounded bg-white/[0.04]" />
    </div>
  </div>
);
