"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DrawerBody,
  DrawerHeader,
  DrawerHeaderTitle,
  OverlayDrawer,
} from "@fluentui/react-components";
import { ClerkLoading, GoogleOneTap, useAuth } from "@clerk/nextjs";
import { SiDiscord, SiGithub } from "@icons-pack/react-simple-icons";
import {
  DataBarVertical20Regular,
  Dismiss20Regular,
  DrinkCoffee20Regular,
  Grid20Regular,
  Navigation20Regular,
  News20Regular,
  PersonArrowRight20Regular,
} from "@fluentui/react-icons";
import AdminUserButton from "@/components/settings/admin-user-button";
import { cn } from "@/lib/utils";
import { absoluteUrl, signInHref } from "@/lib/auth-links";
import { Logo } from "./logo";
import { AddAppButton } from "./add-app-button";
import { LINKS, PRIMARY_NAV } from "./links";

const NAV_ICONS: Record<string, React.ElementType> = {
  "/": Grid20Regular,
  "/#news": News20Regular,
  "/statistics": DataBarVertical20Regular,
};

const isActive = (pathname: string, href: string) => {
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
};

const GithubIcon = () => <SiGithub size={20} />;
const DiscordIcon = () => <SiDiscord size={20} />;

function AccountSkeleton() {
  return (
    <span
      aria-hidden
      className="block h-8 w-8 animate-pulse rounded-full"
      style={{ backgroundColor: "var(--colorNeutralBackground1Hover)" }}
    />
  );
}

/**
 * The site-wide header.
 *
 * One bar for every page (the app pages previously had no navigation at all),
 * with the two things people come to do — find an app and add one — always
 * within reach. On narrow screens secondary links fold into a slide-out menu
 * while "Add" stays visible.
 *
 * Links never prefetch: every page renders this bar, and each prefetch of a
 * dynamic route is another full Worker render on the free plan.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const signIn = signInHref(absoluteUrl(pathname || "/"));

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
        style={{ backgroundColor: "var(--colorBrandBackground)", color: "var(--colorNeutralForegroundOnBrand)" }}
      >
        Skip to content
      </a>
      <header
        className="sticky top-0 z-50 border-b"
        style={{
          backgroundColor: "var(--colorNeutralBackground1)",
          borderColor: "var(--colorNeutralStroke3)",
        }}
      >
        <div className="mx-auto flex h-[var(--header-h)] w-full max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <Logo />

          <nav aria-label="Main" className="ml-6 hidden h-full items-stretch md:flex">
            {PRIMARY_NAV.map(({ href, label }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  className="nav-tab fluent-focus"
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <div className="hidden items-center lg:flex">
              <a
                href={LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-icon"
                aria-label="Contribute on GitHub"
                title="Contribute on GitHub"
              >
                <SiGithub size={18} />
              </a>
              <a
                href={LINKS.discord}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-icon"
                aria-label="Join our Discord"
                title="Join our Discord"
              >
                <SiDiscord size={18} />
              </a>
              <span aria-hidden className="mx-2 h-5 w-px" style={{ backgroundColor: "var(--colorNeutralStroke2)" }} />
            </div>

            <AddAppButton size="sm" className="sm:hidden" label="Add" />
            <AddAppButton className="hidden sm:inline-flex" />

            <div className="flex items-center pl-1">
              <ClerkLoading>
                <AccountSkeleton />
              </ClerkLoading>
              {isLoaded && isSignedIn && <AdminUserButton />}
              {isLoaded && !isSignedIn && (
                <a href={signIn} className="btn btn-ghost hidden md:inline-flex">
                  Sign in
                </a>
              )}
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-icon md:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Navigation20Regular />
            </button>
          </div>
        </div>
      </header>

      <OverlayDrawer
        position="end"
        open={menuOpen}
        onOpenChange={(_, data) => setMenuOpen(data.open)}
        className="!w-[min(20rem,88vw)]"
      >
        <DrawerHeader>
          <DrawerHeaderTitle
            action={
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                aria-label="Close menu"
                onClick={closeMenu}
              >
                <Dismiss20Regular />
              </button>
            }
          >
            Menu
          </DrawerHeaderTitle>
        </DrawerHeader>
        <DrawerBody>
          <div className="flex flex-col gap-6 pb-6">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {PRIMARY_NAV.map(({ href, label }) => {
                const Icon = NAV_ICONS[href];
                const active = isActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "drawer-item fluent-focus",
                      active && "drawer-item-active",
                    )}
                  >
                    <Icon aria-hidden />
                    {label}
                  </Link>
                );
              })}
            </nav>

            <div className="surface p-4">
              <p className="type-body1 fg1 font-semibold">
                Help grow the list
              </p>
              <p className="type-caption1 fg3 mt-1">
                Add a missing app, or open any app and vote on whether its
                status is right.
              </p>
              <div onClick={closeMenu}>
                <AddAppButton className="mt-3 w-full" />
              </div>
            </div>

            <div>
              <p className="type-caption1 fg3 mb-1 px-3 font-semibold">
                Community
              </p>
              <div className="flex flex-col gap-1">
                {[
                  { href: LINKS.discord, label: "Discord", Icon: DiscordIcon },
                  { href: LINKS.github, label: "GitHub", Icon: GithubIcon },
                  { href: LINKS.sponsor, label: "Buy us a coffee", Icon: DrinkCoffee20Regular },
                ].map(({ href, label, Icon }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="drawer-item fluent-focus"
                  >
                    <Icon aria-hidden />
                    {label}
                  </a>
                ))}
              </div>
            </div>

            {isLoaded && !isSignedIn && (
              <a href={signIn} className="btn btn-secondary w-full">
                <PersonArrowRight20Regular aria-hidden />
                Sign in
              </a>
            )}

            <div className="type-caption1 flex gap-4 px-3">
              <Link
                href="/privacy-policy"
                prefetch={false}
                onClick={closeMenu}
                className="fluent-link"
              >
                Privacy
              </Link>
              <Link
                href="/terms-of-service"
                prefetch={false}
                onClick={closeMenu}
                className="fluent-link"
              >
                Terms
              </Link>
            </div>
          </div>
        </DrawerBody>
      </OverlayDrawer>

      <GoogleOneTap />
    </>
  );
}
