"use client";

import React from "react";
import { useAuth } from "@clerk/nextjs";
import { Badge, ProgressBar, Spinner } from "@fluentui/react-components";
import {
  CheckmarkCircle16Filled,
  CheckmarkCircle20Filled,
  PersonArrowRight20Regular,
  Vote24Regular,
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
    ? `Not verified yet. If you've tried it, your vote decides its status.`
    : `Pick what you experienced on your Windows on ARM device. When ${COMMUNITY_VOTE_THRESHOLD} people agree, the listed status updates.`;

  let footer: React.ReactNode = null;
  if (isPending || busy) {
    footer = (
      <span className="fg2 flex items-center gap-2">
        <Spinner size="extra-tiny" aria-hidden />
        {isPending ? "Loading votes…" : "Saving your vote…"}
      </span>
    );
  } else if (signedOut) {
    footer = (
      <>
        <span className="fg2">Sign in to vote. It&apos;s free and keeps votes honest.</span>
        <a
          href={signInHref(absoluteUrl(`/${app.id}#status-vote`))}
          className="btn btn-primary sm:ml-auto"
        >
          <PersonArrowRight20Regular aria-hidden />
          Sign in to vote
        </a>
      </>
    );
  } else if (hintCountsAsVote) {
    footer = (
      <span className="fg2">
        You added this app, so the status you submitted already counts as your
        vote.
      </span>
    );
  } else if (canVote && votedStatus) {
    footer = (
      <>
        <span className="success-fg flex items-center gap-2">
          <CheckmarkCircle16Filled aria-hidden />
          You voted <strong className="font-semibold">{votedStatus.name}</strong>
        </span>
        <span className="fg3">Pick another option to change it.</span>
        <button
          type="button"
          className="btn btn-ghost sm:ml-auto"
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
    );
  } else {
    footer = (
      <span className="fg2">Choose the option that matches your experience.</span>
    );
  }

  return (
    <section
      id="status-vote"
      aria-labelledby="status-vote-heading"
      className="surface overflow-hidden"
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:p-5">
        <div className="flex min-w-0 gap-3">
          <span aria-hidden className="fg-brand mt-0.5 flex text-[24px]">
            <Vote24Regular />
          </span>
          <div className="min-w-0">
            <h2 id="status-vote-heading" className="type-subtitle1 fg1">
              {title}
            </h2>
            <p className="type-body1 fg2 mt-0.5 max-w-2xl">{lead}</p>
          </div>
        </div>

        <div className="shrink-0 pl-9 sm:w-52 sm:pl-0">
          {votesToDecide > 0 ? (
            <>
              <p className="type-caption1 fg2 flex justify-between">
                <span>Matching votes</span>
                <span className="tabular-nums">
                  {leadingCount} of {COMMUNITY_VOTE_THRESHOLD}
                </span>
              </p>
              <ProgressBar
                className="mt-1.5"
                thickness="large"
                max={COMMUNITY_VOTE_THRESHOLD}
                value={leadingCount}
                aria-label="Matching votes"
              />
            </>
          ) : (
            <p className="type-body1 success-fg flex items-center gap-1.5">
              <CheckmarkCircle16Filled aria-hidden />
              Confirmed by the community
            </p>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label="Choose a status"
        className="grid grid-cols-2 gap-2 px-4 pb-4 sm:px-5 sm:pb-5 lg:grid-cols-4"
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
              title={status.text}
              onClick={() => handleVote(status.id)}
              className={cn(
                "choice-tile fluent-focus",
                unavailable && !selected && "choice-tile-unavailable",
              )}
            >
              {current && (
                <Badge
                  size="small"
                  appearance="tint"
                  color="brand"
                  className="!absolute left-2 top-2"
                >
                  Current
                </Badge>
              )}
              {selected && (
                <span className="fg-brand absolute right-2 top-2 flex text-[20px]">
                  <CheckmarkCircle20Filled aria-hidden />
                </span>
              )}
              <span
                aria-hidden
                className="flex text-[28px]"
                style={{ color: status.color }}
              >
                <FluentIcon name={status.icon} />
              </span>
              <span className="type-body1 fg1 font-semibold">{status.name}</span>
              <span className="sr-only">: {status.text}.</span>
              <span className="type-caption1 fg3 tabular-nums">
                {count} {count === 1 ? "vote" : "votes"}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="hairline type-body1 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-t px-4 py-2.5 sm:px-5"
        style={{ backgroundColor: "var(--colorNeutralBackground1)" }}
        aria-live="polite"
      >
        {footer}
      </div>
    </section>
  );
}
