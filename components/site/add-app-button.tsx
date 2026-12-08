"use client";

import React from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useContribute } from "@/components/contribute/contribute-provider";

interface AddAppButtonProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "secondary";
  /** Overrides the visible label; the accessible name stays descriptive. */
  label?: string;
}

/** The one call to action for contributing a new app, used site-wide. */
export function AddAppButton({
  className,
  size = "md",
  variant = "primary",
  label = "Add an app",
}: AddAppButtonProps) {
  const { openAddApp } = useContribute();

  return (
    <button
      type="button"
      onClick={openAddApp}
      aria-label={label === "Add an app" ? undefined : "Add an app"}
      className={cn(
        "btn",
        variant === "primary" ? "btn-primary" : "btn-secondary",
        size === "lg" && "btn-lg",
        size === "sm" && "btn-sm",
        className,
      )}
    >
      <Plus size={size === "lg" ? 18 : 16} strokeWidth={2.5} aria-hidden />
      {label}
    </button>
  );
}
