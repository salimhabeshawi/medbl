"use client";

import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { DesktopNav } from "./desktop-nav";
import { MobileNav } from "./mobile-nav";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";
import { Button } from "@/components/ui/button";
import { SubmissionMenu } from "./submission-menu";
import { LanguageToggle } from "./language-toggle";
import { SearchDialog } from "./search-dialog";
import { useSession } from "./session-provider";
import { Logo } from "@/components/brand/logo";
import { T } from "@/components/i18n/localized";
import { isModerator } from "@/lib/roles";

type NavIcon =
  | "home"
  | "poems"
  | "poets"
  | "submit"
  | "favorites"
  | "saved"
  | "submissions"
  | "profile"
  | "moderate";

type NavLink = {
  href: string;
  labelKey: string;
  icon: NavIcon;
  /** Staff-only: render the pending-moderation dot next to the label. */
  dot?: boolean;
  /** Only in the app installed on a phone or tablet. */
  mobileAppOnly?: boolean;
};

// Kept on the device, so it is offered to signed-out readers too.
const SAVED_LINK: NavLink = {
  href: "/saved",
  labelKey: "saved",
  icon: "saved",
  mobileAppOnly: true,
};

/**
 * The same HTML for everyone: account links appear once SessionProvider has
 * read the session, because public pages are cached and shared.
 */
export function SiteHeader() {
  const { user } = useSession();
  const isStaff = user ? isModerator(user.role) : false;
  const role = user?.role ?? null;

  const browseLinks: NavLink[] = [
    { href: "/home", labelKey: "home", icon: "home" },
    { href: "/poems", labelKey: "poems", icon: "poems" },
    { href: "/poets", labelKey: "poets", icon: "poets" },
    ...(user
      ? [{ href: "/favorites", labelKey: "favorites", icon: "favorites" as const }]
      : []),
    SAVED_LINK,
    ...(isStaff
      ? [
          {
            href: "/moderate",
            labelKey: "moderate",
            icon: "moderate" as const,
            dot: user?.moderationDot,
          },
        ]
      : []),
  ];
  const links: NavLink[] = user
    ? [...browseLinks, { href: "/profile", labelKey: "profile", icon: "profile" }]
    : browseLinks;

  return (
    <header className="site-header sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 md:py-3.5">
        <Link
          href="/home"
          aria-label="Medbl"
          className="transition hover:opacity-80"
        >
          <Logo
            variant="lockup-horizontal"
            className="h-8 origin-left scale-125 text-foreground"
          />
        </Link>

        {/* Desktop nav (md and up) - no hamburger */}
        <div className="flex items-center gap-4">
          <DesktopNav links={browseLinks} />
          {user ? (
            <div className="hidden md:block">
              <SubmissionMenu />
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <SearchDialog />
          <LanguageToggle />

          {/* Desktop auth controls */}
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {user ? (
              <UserMenu email={user.email} role={user.role} />
            ) : (
              <>
              <Skeleton className="session-pending size-8 rounded-full" />
              <div className="guest-only flex items-center gap-2">
                <Link
                  href="/login"
                  // A signed-in reader has these links hidden, not removed.
                  prefetch={false}
                  className="text-sm font-medium text-foreground transition hover:text-primary"
                >
                  <T ns="Nav" k="login" />
                </Link>
                <Button asChild size="sm">
                  <Link href="/signup" prefetch={false}><T ns="Nav" k="signup" /></Link>
                </Button>
              </div>
              </>
            )}
          </div>

          {/* Mobile hamburger (below md) */}
          <MobileNav links={links} role={role} />
        </div>
      </div>
    </header>
  );
}
