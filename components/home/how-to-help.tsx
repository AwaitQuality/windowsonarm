import React from "react";
import Link from "next/link";
import {
  AddCircle24Regular,
  ArrowRight16Regular,
  Chat24Regular,
  Open16Regular,
  Vote24Regular,
} from "@fluentui/react-icons";
import { AddAppButton } from "@/components/site/add-app-button";
import { LINKS } from "@/components/site/links";
import { COMMUNITY_VOTE_THRESHOLD, PENDING_STATUS_ID } from "@/lib/schemas/post";

function HelpCard({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <div className="surface flex w-[82%] max-w-[22rem] shrink-0 snap-start flex-col p-4 sm:p-5 md:w-auto md:max-w-none">
      <span aria-hidden className="fg-brand flex text-[24px]">
        {icon}
      </span>
      <h3 className="type-subtitle2 fg1 mt-3">{title}</h3>
      <p className="type-body1 fg2 mt-1 flex-1">{children}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}

/**
 * The ways to contribute, spelled out on the homepage. Adding an app used to
 * be a single button that read "Loading..." or "Sign in to request an app",
 * and status voting was only discoverable by opening an app.
 */
export function HowToHelp() {
  return (
    <section aria-labelledby="help-heading">
      <h2 id="help-heading" className="type-title3 fg1">
        Help keep the list accurate
      </h2>
      <p className="type-body1 fg2 mt-1">
        Everything here comes from people like you. Pick whichever takes a
        minute.
      </p>

      <div className="scroll-row mt-4 snap-x snap-mandatory gap-3 md:mx-0 md:grid md:snap-none md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
        <HelpCard
          icon={<AddCircle24Regular />}
          title="Add a missing app"
          action={<AddAppButton />}
        >
          Not on the list? Submit it in about a minute. Unsure how it runs? The
          community will test it.
        </HelpCard>

        <HelpCard
          icon={<Vote24Regular />}
          title="Confirm or correct a status"
          action={
            <Link
              href={`/?status=${PENDING_STATUS_ID}#apps`}
              prefetch={false}
              className="btn btn-secondary"
            >
              Apps waiting for votes
              <ArrowRight16Regular aria-hidden />
            </Link>
          }
        >
          Open any app and answer “Is this status right?” When{" "}
          {COMMUNITY_VOTE_THRESHOLD} people agree, the status updates
          automatically.
        </HelpCard>

        <HelpCard
          icon={<Chat24Regular />}
          title="Ask and share on Discord"
          action={
            <a
              href={LINKS.discord}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              Join the Discord
              <Open16Regular aria-hidden />
            </a>
          }
        >
          Get help with an app, share workarounds and talk Windows on ARM with
          other users.
        </HelpCard>
      </div>
    </section>
  );
}
