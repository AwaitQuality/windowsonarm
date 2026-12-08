import React from "react";
import Link from "next/link";
import { Logo } from "./logo";
import { LINKS } from "./links";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { href: "/", label: "All apps", internal: true },
      { href: "/#news", label: "News", internal: true },
      { href: "/statistics", label: "Statistics", internal: true },
    ],
  },
  {
    title: "Community",
    links: [
      { href: LINKS.discord, label: "Discord" },
      { href: LINKS.github, label: "Contribute on GitHub" },
      { href: LINKS.reportIssue, label: "Report wrong info" },
      { href: LINKS.sponsor, label: "Buy us a coffee" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy-policy", label: "Privacy Policy", internal: true },
      { href: "/terms-of-service", label: "Terms of Service", internal: true },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="hairline mt-20 border-t">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div className="max-w-xs">
          <Logo />
          <p className="type-body1 fg3 mt-3">
            A community-maintained list of apps and games and how well they
            run on Windows on ARM devices.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className="type-body1 fg1 font-semibold">
              {column.title}
            </h2>
            <ul className="mt-3 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  {"internal" in link && link.internal ? (
                    <Link
                      href={link.href}
                      prefetch={false}
                      className="type-body1 subtle-link fluent-focus"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="type-body1 subtle-link fluent-focus"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="hairline border-t">
        <p className="mx-auto w-full max-w-7xl px-4 py-5 type-caption1 fg3 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Windows on ARM. Information is
          community-sourced — please verify before making purchase decisions.
        </p>
      </div>
    </footer>
  );
}
