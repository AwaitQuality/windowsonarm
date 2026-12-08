import React from "react";
import { cn } from "@/lib/utils";

export const BlogCardSkeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn("surface flex flex-col overflow-hidden", className)}>
    <div className="aspect-[16/9] w-full skeleton" />
    <div className="space-y-3 p-5">
      <div className="skeleton h-3 w-1/3 rounded" />
      <div className="skeleton h-4 w-4/5 rounded" />
      <div className="skeleton h-3 w-full rounded opacity-60" />
    </div>
  </div>
);
