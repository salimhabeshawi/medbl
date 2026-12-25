import Link from "next/link";
import {
  getCurrentUserWithRole,
  getModerationPendingCounts,
  hasPendingModeration,
  isModerator,
} from "@/lib/moderation";
import { recordActivityAfterResponse } from "@/lib/activity";
import { DesktopNav } from "./desktop-nav";
import { MobileNav } from "./mobile-nav";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";
import { Button } from "@/components/ui/button";
import { SubmissionMenu } from "./submission-menu";
import { LanguageToggle } from "./language-toggle";
import { Logo } from "@/components/brand/logo";
import { T } from "@/components/i18n/localized";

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

export async function SiteHeader() {
  const user = await getCurrentUserWithRole();
  const isStaff = user ? isModerator(user.role) : false;
  const role = user?.role ?? null;
  if (user) await recordActivityAfterResponse();

  // Fetched here, next to the role check that decides whether the Moderation
  // link renders at all, so the dot costs one staff-only RPC on page load and
  // nothing at all for signed-out visitors and members. No polling: it simply
  // reflects the totals as of this render. Moderation actions revalidate the
  // root layout, so it also refreshes right after a review.
  const showModerationDot = isStaff
    ? hasPendingModeration(await getModerationPendingCounts())
    : false;

  const links: NavLink[] = [
    { href: "/home", labelKey: "home", icon: "home" },
    { href: "/poems", labelKey: "poems", icon: "poems" },
    { href: "/poets", labelKey: "poets", icon: "poets" },
    ...(user
      ? [
          {
            href: "/favorites",
            labelKey: "favorites",
            icon: "favorites" as const,
          },
        ]
      : []),
    SAVED_LINK,
    ...(user
      ? [{ href: "/profile", labelKey: "profile", icon: "profile" as const }]
      : []),
    ...(isStaff
      ? [
          {
            href: "/moderate",
            labelKey: "moderate",
            icon: "moderate" as const,
            dot: showModerationDot,
          },
        ]
      : []),
  ];

  const browseLinks: NavLink[] = [
    { href: "/home", labelKey: "home", icon: "home" },
    { href: "/poems", labelKey: "poems", icon: "poems" },
    { href: "/poets", labelKey: "poets", icon: "poets" },
    ...(user
      ? [
          {
            href: "/favorites",
            labelKey: "favorites",
            icon: "favorites" as const,
          },
        ]
      : []),
    SAVED_LINK,
    ...(isStaff
      ? [
          {
            href: "/moderate",
            labelKey: "moderate",
            icon: "moderate" as const,
            dot: showModerationDot,
          },
        ]
      : []),
  ];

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
          <LanguageToggle />

          {/* Desktop auth controls */}
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {user ? (
              <UserMenu email={user.email} role={user.role} />
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-sm font-medium text-foreground transition hover:text-primary"
                >
                  <T ns="Nav" k="login" />
                </Link>
                <Button asChild size="sm">
                  <Link href="/signup"><T ns="Nav" k="signup" /></Link>
                </Button>
              </div>
            )}
          </div>

          {/* Mobile hamburger (below md) */}
          <MobileNav links={links} role={role} />
        </div>
      </div>
    </header>
  );
}
