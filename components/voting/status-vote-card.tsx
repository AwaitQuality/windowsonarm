"use client";

import React from "react";
import { useAuth } from "@clerk/nextjs";
import { Check, CheckCircle2, Loader2, LogIn, Users } from "lucide-react";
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
      className="surface relative overflow-hidden border-blue-400/25 bg-gradient-to-br from-blue-500/[0.08] via-transparent to-transparent p-5 sm:p-7"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-1.5">
            <Users size={14} aria-hidden />
            Community vote
          </p>
          <h2
            id="status-vote-heading"
            className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl"
          >
            {title}
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-neutral-400 sm:text-[15px]">
            {lead}{" "}
            <span className="text-neutral-300">
              When {COMMUNITY_VOTE_THRESHOLD} people pick the same answer, the
              listed status updates automatically.
            </span>
          </p>
        </div>

        <div className="shrink-0 lg:w-64 lg:pt-7">
          {votesToDecide > 0 ? (
            <>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-neutral-300">Votes to decide</span>
                <span className="tabular-nums text-neutral-400">
                  {leadingCount} / {COMMUNITY_VOTE_THRESHOLD}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-blue-500 transition-[width] duration-500"
                  style={{
                    width: `${(leadingCount / COMMUNITY_VOTE_THRESHOLD) * 100}%`,
                  }}
                />
              </div>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm text-emerald-300">
              <CheckCircle2 size={16} aria-hidden />
              The community has confirmed a status
            </p>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label="Choose a status"
        className="mt-6 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-4"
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
                "group relative flex items-start gap-3 rounded-xl border p-3.5 text-left outline-none transition-all duration-150 focus-visible:ring-2 focus-visible:ring-blue-400",
                selected
                  ? "border-transparent ring-2"
                  : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]",
                unavailable && !selected && "cursor-not-allowed opacity-60 hover:border-white/10 hover:bg-white/[0.03]",
              )}
              style={
                selected
                  ? ({
                      backgroundColor: `${status.color}1f`,
                      "--tw-ring-color": status.color,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              <span
                aria-hidden
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[18px]"
                style={{ color: status.color, backgroundColor: `${status.color}1f` }}
              >
                <FluentIcon name={status.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="font-semibold text-white">{status.name}</span>
                  {current && (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-300">
                      Listed
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[13px] leading-5 text-neutral-400">
                  {status.text}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-sm font-semibold tabular-nums text-neutral-300">
                  {count}
                </span>
                {selected && (
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full text-white"
                    style={{ backgroundColor: status.color }}
                  >
                    <Check size={13} strokeWidth={3} aria-hidden />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {(isPending || busy) && (
          <span className="flex items-center gap-2 text-neutral-400">
            <Loader2 size={16} className="animate-spin" aria-hidden />
            {isPending ? "Loading votes…" : "Saving your vote…"}
          </span>
        )}

        {signedOut && (
          <>
            <a
              href={signInHref(absoluteUrl(`/${app.id}#status-vote`))}
              className="btn btn-primary"
            >
              <LogIn size={16} aria-hidden />
              Sign in to vote
            </a>
            <span className="text-neutral-400">
              Free and takes a few seconds — it keeps votes honest.
            </span>
          </>
        )}

        {hintCountsAsVote && (
          <span className="text-neutral-400">
            You added this app, so the status you submitted already counts as
            your vote.
          </span>
        )}

        {canVote && !busy && votedStatus && (
          <>
            <span className="flex items-center gap-2 text-emerald-300">
              <CheckCircle2 size={16} aria-hidden />
              You voted <strong className="font-semibold">{votedStatus.name}</strong>
            </span>
            <span className="text-neutral-500">Change it anytime by picking another.</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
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
          <span className="text-neutral-400">Pick the option that matches your experience.</span>
        )}
      </div>
    </section>
  );
}
