import React from "react";
import { FluentIcon } from "@/lib/hooks/useFluentIcon";
import CommunityVoteIndicator from "@/components/voting/community-vote-indicator";
import { cn } from "@/lib/utils";

interface StatusLike {
  name: string;
  color: string;
  icon: string;
  text?: string;
}

interface StatusBadgeProps {
  status: StatusLike | null | undefined;
  /** Show the full sentence ("Yes, natively supported") instead of the name. */
  long?: boolean;
  size?: "sm" | "md" | "lg";
  communityVoted?: boolean;
  className?: string;
}

/**
 * A status as a tinted pill in its own colour, so "Native", "Emulated" and
 * "Not supported" are told apart at a glance rather than by reading.
 */
export function StatusBadge({
  status,
  long = false,
  size = "md",
  communityVoted = false,
  className,
}: StatusBadgeProps) {
  const color = status?.color ?? "#a3a3a3";
  const label = (long ? status?.text : status?.name) ?? "Testing";

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border font-medium",
        size === "sm" && "h-6 px-2 text-xs",
        size === "md" && "h-7 px-2.5 text-[13px]",
        size === "lg" && "h-9 px-3.5 text-[15px] sm:h-10 sm:px-4 sm:text-base",
        className,
      )}
      style={{
        color,
        backgroundColor: `${color}1f`,
        borderColor: `${color}40`,
      }}
    >
      {status && (
        <span
          aria-hidden
          className={cn(
            "inline-flex shrink-0",
            size === "lg" ? "text-[18px]" : "text-[14px]",
          )}
        >
          <FluentIcon name={status.icon} />
        </span>
      )}
      <span className="truncate">{label}</span>
      {communityVoted && (
        <CommunityVoteIndicator size={size === "lg" ? 16 : 13} />
      )}
    </span>
  );
}
