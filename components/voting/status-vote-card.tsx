"use client";

import React from "react";
import { useAuth } from "@clerk/nextjs";
import { Badge, ProgressBar, Spinner } from "@fluentui/react-components";
import {
  CheckmarkCircle16Filled,
  CheckmarkCircle20Filled,
  PeopleCommunity20Regular,
  PersonArrowRight20Regular,
} from "@fluentui/react-icons";
import { FullPost } from "@/lib/types/prisma/prisma-types";
import { InfoResponse } from "@/lib/backend/response/info/InfoResponse";
import { useToast } from "@/lib/hooks/useToast";
import { useStatusVote } from "@/lib/hooks/useStatusVote";
import type { VoteStatusResponse } from "@/lib/backend/voting";
import { FluentIcon } from "@/lib/hooks/useFluentIcon";
import { COMMUNITY_VOTE_THRESHOLD, PENDING_STATUS_ID } from "@/lib/schemas/post";
import { absoluteUrl, signInHref } from "@/lib/auth-links";
import { cn } from "@/lib/utils";

interface StatusVoteCardProps {
  app: FullPost;
  info: InfoResponse;
  /** Tally resolved during the server render; avoids a fetch on mount. */
  initialSummary?: VoteStatusResponse;
}

/**
 * The ballot, directly under the hero and linked from its "Suggest a status
 * change" button.
 *
 * Each status is a large tile carrying its plain-language meaning ("Yes,
 * supported through Prism emulation"), so a visitor knows what they are
 * choosing, and the copy says exactly what a vote does: when enough people
 * agree, the listed status changes. Signed-out visitors can still pick a tile;
 * it takes them to sign in and back here.
 */
export default function StatusVoteCard({
  app,
  info,
  initialSummary,
}: StatusVoteCardProps) {
  const { isSignedIn, isLoaded, userId } = useAuth();
  const { notify } = useToast();
  const { summary, isPending, vote, clearVote } = useStatusVote(
    app.id,
    initialSummary,
  );

  const statuses = info.status
    .filter((status) => status.id !== PENDING_STATUS_ID)
    .sort((a, b) => a.index - b.index);

  const isSubmitter = Boolean(userId && app.user_id === userId);
  const hintCountsAsVote = isSubmitter && app.status_hint != null;
  const busy = vote.isPending || clearVote.isPending;
  const canVote = isLoaded && isSignedIn && !hintCountsAsVote;
  const signedOut = isLoaded && !isSignedIn;

  const countFor = (statusId: number) =>
    summary?.votes.find((tally) => tally.status_id === statusId)?.count ?? 0;

  const leadingCount = statuses.reduce(
    (max, status) => Math.max(max, countFor(status.id)),
    0,
  );
  const votesToDecide = Math.max(0, COMMUNITY_VOTE_THRESHOLD - leadingCount);

  // Keyed off the status actually being shown, not the admin-set one: an app can
  // still be pending review while the community has already decided it.
  const shownStatusId = summary?.effective_status_id ?? app.effective_status_id;
  const undecided = shownStatusId === PENDING_STATUS_ID;
  const userVote = summary?.userVote ?? null;
  const votedStatus = statuses.find((status) => status.id === userVote);

  const handleVote = (statusId: number) => {
    if (signedOut) {
      window.location.assign(
        signInHref(absoluteUrl(`/${app.id}#status-vote`)),
      );
      return;
    }
    if (!canVote || busy || statusId === userVote) return;
    vote.mutate(statusId, {
      onSuccess: () => notify("Thanks — your vote was recorded"),
      onError: (error) => notify("Vote not recorded", error.message, "error"),
    });
  };

  const title = undecided
    ? `How does ${app.title} run on your ARM device?`
    : "Is this status right?";

  const lead = undecided
    ? "This app hasn't been verified yet. If you've tried it, your vote decides its status."
    : `Tried ${app.title} on a Windows on ARM device? Confirm the status, or pick what you actually experienced.`;

  return (
    <section
      id="status-vote"
      aria-labelledby="status-vote-heading"
      className="surface p-4 sm:p-6"
      style={{ borderColor: "var(--colorBrandStroke2)" }}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-1.5">
            <PeopleCommunity20Regular aria-hidden />
            Community vote
          </p>
          <h2
            id="status-vote-heading"
            className="type-title3 fg1 mt-1"
          >
            {title}
          </h2>
          <p className="type-body1 fg2 mt-1">
            {lead}{" "}
            <span className="fg1">
              When {COMMUNITY_VOTE_THRESHOLD} people pick the same answer, the
              listed status updates automatically.
            </span>
          </p>
        </div>

        <div className="shrink-0 lg:w-64 lg:pt-8">
          {votesToDecide > 0 ? (
            <>
              <div className="type-body1 flex items-baseline justify-between">
                <span className="fg2">Votes to decide</span>
                <span className="tabular-nums fg3">
                  {leadingCount} / {COMMUNITY_VOTE_THRESHOLD}
                </span>
              </div>
              <ProgressBar
                className="mt-2"
                thickness="large"
                max={COMMUNITY_VOTE_THRESHOLD}
                value={leadingCount}
                aria-label="Votes to decide"
              />
            </>
          ) : (
            <p className="type-body1 success-fg flex items-center gap-2">
              <CheckmarkCircle16Filled aria-hidden />
              The community has confirmed a status
            </p>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label="Choose a status"
        className="mt-5 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-4"
      >
        {statuses.map((status) => {
          const selected = userVote === status.id;
          const current = shownStatusId === status.id;
          const count = countFor(status.id);
          // Only dimmed when voting is genuinely unavailable — not while Clerk
          // is still loading, which would flash every tile grey on page load.
          const unavailable = hintCountsAsVote;
          const disabled = isPending || busy || unavailable || !isLoaded;

          return (
            <button
              key={status.id}
              type="button"
              aria-pressed={selected}
              disabled={disabled && !selected}
              aria-disabled={disabled}
              onClick={() => handleVote(status.id)}
              className={cn(
                "choice-tile fluent-focus",
                unavailable && !selected && "choice-tile-unavailable",
              )}
            >
              <span
                aria-hidden
                className="mt-0.5 flex shrink-0 text-[20px]"
                style={{ color: status.color }}
              >
                <FluentIcon name={status.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="type-body1 fg1 font-semibold">{status.name}</span>
                  {current && (
                    <Badge size="small" appearance="tint" color="informative">
                      Listed
                    </Badge>
                  )}
                </span>
                <span className="type-caption1 fg3 mt-0.5 block">
                  {status.text}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="type-body1 fg2 font-semibold tabular-nums">
                  {count}
                </span>
                {selected && (
                  <span className="fg-brand flex text-[20px]">
                    <CheckmarkCircle20Filled aria-hidden />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="type-body1 mt-4 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2">
        {(isPending || busy) && (
          <span className="flex items-center gap-2 fg3">
            <Spinner size="extra-tiny" aria-hidden />
            {isPending ? "Loading votes…" : "Saving your vote…"}
          </span>
        )}

        {signedOut && (
          <>
            <a
              href={signInHref(absoluteUrl(`/${app.id}#status-vote`))}
              className="btn btn-primary"
            >
              <PersonArrowRight20Regular aria-hidden />
              Sign in to vote
            </a>
            <span className="fg3">
              Free and takes a few seconds — it keeps votes honest.
            </span>
          </>
        )}

        {hintCountsAsVote && (
          <span className="fg3">
            You added this app, so the status you submitted already counts as
            your vote.
          </span>
        )}

        {canVote && !busy && votedStatus && (
          <>
            <span className="success-fg flex items-center gap-2">
              <CheckmarkCircle16Filled aria-hidden />
              You voted <strong className="font-semibold">{votedStatus.name}</strong>
            </span>
            <span className="fg3">Change it anytime by picking another.</span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                clearVote.mutate(undefined, {
                  onSuccess: () => notify("Vote removed"),
                  onError: (error) =>
                    notify("Vote not removed", error.message, "error"),
                })
              }
            >
              Remove my vote
            </button>
          </>
        )}

        {canVote && !busy && !votedStatus && (
          <span className="fg3">Pick the option that matches your experience.</span>
        )}
      </div>
    </section>
  );
}
