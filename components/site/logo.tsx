import React from "react";
import Link from "next/link";
import { DeveloperBoard20Filled } from "@fluentui/react-icons";
import { cn } from "@/lib/utils";

/** Wordmark: a Fluent System Icon on a solid brand tile, Segoe UI semibold. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      prefetch={false}
      aria-label="Windows on ARM — home"
      className={cn(
        "fluent-focus flex shrink-0 items-center gap-2.5 rounded",
        className,
      )}
    >
      <span
        className="grid h-7 w-7 place-items-center rounded"
        style={{
          backgroundColor: "var(--colorBrandBackground)",
          color: "var(--colorNeutralForegroundOnBrand)",
        }}
      >
        <DeveloperBoard20Filled aria-hidden />
      </span>
      <span className="type-subtitle2 fg1 whitespace-nowrap">
        Windows on ARM
      </span>
    </Link>
  );
}
