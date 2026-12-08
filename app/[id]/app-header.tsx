"use client";

import Link from "next/link";
import dayjs from "dayjs";
import {
  ChevronRight12Regular,
  Open20Regular,
  Vote20Regular,
} from "@fluentui/react-icons";
import { FullPost } from "@/lib/types/prisma/prisma-types";
import { Container } from "@/components/ui/container";
import { StatusBadge } from "@/components/ui/status-badge";
import ShareButton from "@/components/share-button";

export default function AppHeader({ app }: { app: FullPost }) {
  const displayStatus = app.effective_status ?? app.status;
  const author = app.user?.username || "Anonymous";

  return (
    <section className="hero-wash hairline border-b">
      <Container className="py-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="type-body1 mb-5 flex items-center gap-1.5">
          <Link href="/" prefetch={false} className="subtle-link fluent-focus rounded">
            All apps
          </Link>
          {app.category && (
            <>
              <ChevronRight12Regular aria-hidden className="fg3" />
              <Link
                href={`/?category=${app.category.id}#apps`}
                prefetch={false}
                className="subtle-link fluent-focus truncate rounded"
              >
                {app.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <span className="app-tile grid h-16 w-16 shrink-0 place-items-center overflow-hidden p-2 sm:h-20 sm:w-20"
            style={{ borderRadius: "var(--borderRadiusXLarge)", boxShadow: "var(--shadow4)" }}>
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
              <span className="type-title2 fg2">
                {app.title.trim().charAt(0).toUpperCase()}
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="type-title2 sm:type-title1 lg:type-largetitle fg1 text-balance">
              Is {app.title} ARM ready?
            </h1>
            {app.company?.trim() && (
              <p className="type-body2 fg2 mt-1">by {app.company.trim()}</p>
            )}

            <div className="mt-4">
              <StatusBadge
                status={displayStatus}
                long
                size="lg"
                communityVoted={app.community_voted}
              />
            </div>

            <dl className="type-body1 fg3 mt-4 flex flex-wrap gap-x-5 gap-y-1">
              <div className="flex gap-1.5">
                <dt>Added</dt>
                <dd className="fg1">
                  {dayjs(app.created_at).format("MMM D, YYYY")}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt>by</dt>
                <dd className="fg1">{author}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt>Views</dt>
                <dd className="fg1 tabular-nums">
                  {(app._count?.views ?? 0).toLocaleString("en-US")}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-2">
              <a href="#status-vote" className="btn btn-primary">
                <Vote20Regular aria-hidden />
                Suggest a status change
              </a>
              {app.app_url && (
                <a
                  href={app.app_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <Open20Regular aria-hidden />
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
