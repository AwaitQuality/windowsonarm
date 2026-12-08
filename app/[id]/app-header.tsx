"use client";

import Link from "next/link";
import dayjs from "dayjs";
import { ChevronRight, ExternalLink, Vote } from "lucide-react";
import { FullPost } from "@/lib/types/prisma/prisma-types";
import { Container } from "@/components/ui/container";
import { StatusBadge } from "@/components/ui/status-badge";
import ShareButton from "@/components/share-button";

export default function AppHeader({ app }: { app: FullPost }) {
  const displayStatus = app.effective_status ?? app.status;
  const color = displayStatus?.color ?? "#3b82f6";
  const author = app.user?.username || "Anonymous";

  return (
    <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
      {/* Tinted by the app's status colour, so the verdict is felt before it is read. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage: `radial-gradient(60rem 22rem at 15% -10%, ${color}33, transparent 70%), radial-gradient(40rem 20rem at 90% 0%, #4f46e522, transparent 70%)`,
        }}
      />
      <Container className="py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-neutral-400">
          <Link href="/" prefetch={false} className="transition-colors hover:text-white">
            All apps
          </Link>
          {app.category && (
            <>
              <ChevronRight size={14} aria-hidden className="text-neutral-600" />
              <Link
                href={`/?category=${app.category.id}#apps`}
                prefetch={false}
                className="truncate transition-colors hover:text-white"
              >
                {app.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/[0.08] p-2.5 shadow-lg shadow-black/30 ring-1 ring-inset ring-white/10 sm:h-20 sm:w-20">
            {app.icon_url ? (
              <img
                src={app.icon_url}
                alt=""
                width={64}
                height={64}
                decoding="async"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-2xl font-semibold text-neutral-200">
                {app.title.trim().charAt(0).toUpperCase()}
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              Is {app.title} ARM ready?
            </h1>
            {app.company?.trim() && (
              <p className="mt-1.5 text-neutral-400">by {app.company.trim()}</p>
            )}

            <div className="mt-5">
              <StatusBadge
                status={displayStatus}
                long
                size="lg"
                communityVoted={app.community_voted}
              />
            </div>

            <dl className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-neutral-400">
              <div className="flex gap-1.5">
                <dt>Added</dt>
                <dd className="text-neutral-200">
                  {dayjs(app.created_at).format("MMM D, YYYY")}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt>by</dt>
                <dd className="text-neutral-200">{author}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt>Views</dt>
                <dd className="tabular-nums text-neutral-200">
                  {(app._count?.views ?? 0).toLocaleString("en-US")}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              <a href="#status-vote" className="btn btn-primary btn-lg">
                <Vote size={18} aria-hidden />
                Suggest a status change
              </a>
              {app.app_url && (
                <a
                  href={app.app_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-lg"
                >
                  <ExternalLink size={17} aria-hidden />
                  Official website
                </a>
              )}
              <ShareButton url={`https://windowsonarm.org/${app.id}`} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
