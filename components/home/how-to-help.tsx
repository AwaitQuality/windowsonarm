import React from "react";
import Link from "next/link";
import { ArrowRight, PlusCircle, Vote } from "lucide-react";
import { SiDiscord } from "@icons-pack/react-simple-icons";
import { AddAppButton } from "@/components/site/add-app-button";
import { LINKS } from "@/components/site/links";
import { COMMUNITY_VOTE_THRESHOLD, PENDING_STATUS_ID } from "@/lib/schemas/post";

/**
 * The ways to contribute, spelled out on the homepage. Adding an app used to
 * be a single button that read "Loading..." or "Sign in to request an app",
 * and status voting was only discoverable by opening an app.
 */
export function HowToHelp() {
  return (
    <section aria-labelledby="help-heading">
      <p className="eyebrow">Contribute</p>
      <h2
        id="help-heading"
        className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl"
      >
        Help keep the list accurate
      </h2>

      <div className="scroll-row mt-5 snap-x snap-mandatory gap-3 md:mx-0 md:grid md:snap-none md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
        <div className="surface relative flex w-[82%] max-w-[22rem] shrink-0 snap-start flex-col overflow-hidden border-blue-400/25 md:w-auto md:max-w-none bg-gradient-to-b from-blue-500/[0.09] to-transparent p-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500/15 text-blue-300">
            <PlusCircle size={20} aria-hidden />
          </span>
          <h3 className="mt-4 font-semibold text-white">Add a missing app</h3>
          <p className="mt-1 flex-1 text-sm leading-6 text-neutral-400">
            Not on the list? Submit it in about a minute. Unsure how it runs?
            The community will test it.
          </p>
          <AddAppButton className="mt-4 self-start" />
        </div>

        <div className="surface flex w-[82%] max-w-[22rem] shrink-0 snap-start flex-col p-5 md:w-auto md:max-w-none">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
            <Vote size={20} aria-hidden />
          </span>
          <h3 className="mt-4 font-semibold text-white">Confirm or correct a status</h3>
          <p className="mt-1 flex-1 text-sm leading-6 text-neutral-400">
            Open any app and answer <em className="not-italic text-neutral-200">“Is this status
            right?”</em> When {COMMUNITY_VOTE_THRESHOLD} people agree, the status
            updates automatically.
          </p>
          <Link
            href={`/?status=${PENDING_STATUS_ID}#apps`}
            prefetch={false}
            className="btn btn-secondary mt-4 self-start"
          >
            Apps waiting for votes
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>

        <div className="surface flex w-[82%] max-w-[22rem] shrink-0 snap-start flex-col p-5 md:w-auto md:max-w-none">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/15 text-indigo-300">
            <SiDiscord size={20} aria-hidden />
          </span>
          <h3 className="mt-4 font-semibold text-white">Ask & share on Discord</h3>
          <p className="mt-1 flex-1 text-sm leading-6 text-neutral-400">
            Get help with an app, share workarounds and talk Windows on ARM
            with other users.
          </p>
          <a
            href={LINKS.discord}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary mt-4 self-start"
          >
            Join the Discord
            <ArrowRight size={16} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
