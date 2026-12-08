/** Outbound links shared by the header, the mobile menu and the footer. */
export const LINKS = {
  github: "https://github.com/AwaitQuality/windowsonarm",
  discord: "https://discord.gg/8EVWtctVEk",
  sponsor: "https://github.com/sponsors/OpenSource03",
  reportIssue:
    "https://github.com/AwaitQuality/windowsonarm/issues/new?assignees=&labels=incorrect-app-info&projects=&template=application-content-change.yml&title=Content+Change+To+Application+%5B+NAME+%5D+needed.",
} as const;

export const PRIMARY_NAV = [
  { href: "/", label: "Apps" },
  { href: "/#news", label: "News" },
  { href: "/statistics", label: "Statistics" },
] as const;
