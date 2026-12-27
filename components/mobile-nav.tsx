"use client";

import Link from "next/link";
import { useState } from "react";
import { usePublicPathname } from "@/components/use-public-pathname";
import { signOut } from "@/app/actions";
import { ModerationDot } from "@/components/moderation-dot";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import {
  BookOpen,
  Bookmark,
  ClipboardList,
  Heart,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { cn } from "cn";
import { useTranslations } from "next-intl";
import { useIsOnline } from "@/components/use-saved-poems";
import { Logo } from "@/components/brand/logo";

type LinkDef = {
  href: string;
  labelKey: string;
  /** Staff-only: render the pending-moderation dot next to the label. */
  dot?: boolean;
  /** Only in the app installed on a phone or tablet. */
  mobileAppOnly?: boolean;
  icon:
    | "home"
    | "poems"
    | "poets"
    | "categories"
    | "submit"
    | "favorites"
    | "saved"
    | "submissions"
    | "profile"
    | "moderate";
};

const icons = {
  home: Home,
  poems: BookOpen,
  poets: UsersRound,
  categories: LayoutGrid,
  submit: Plus,
  favorites: Heart,
  saved: Bookmark,
  submissions: ClipboardList,
  profile: UserRound,
  moderate: ShieldCheck,
};

function isActive(pathname: string, href: string) {
  if (href === "/home") {
    return pathname === "/home";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileNav({
  links,
  role,
}: {
  links: LinkDef[];
  role: "member" | "moderator" | "admin" | "super_admin" | null;
}) {
  const pathname = usePublicPathname();
  const [open, setOpen] = useState(false);
  // The stored offline pages are the signed-out ones; offering "Sign in" there
  // would suggest the reader had been signed out.
  const online = useIsOnline();
  const redirectParam = encodeURIComponent(pathname);
  const tNav = useTranslations("Nav");
  const tSubmit = useTranslations("Submit");
  const tSubmissions = useTranslations("MySubmissions");

  const primaryLinks = links.filter(
    (l) =>
      l.href !== "/profile" &&
      l.href !== "/submit" &&
      l.href !== "/my-submissions",
  );
  const profileLink = links.find((l) => l.href === "/profile");

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className="border-border bg-background text-foreground md:hidden"
          aria-label={tNav("menu")}
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-72 gap-0 border-l-foreground/20 bg-background p-0 text-foreground"
      >
        <SheetHeader className="flex-row items-center justify-between border-b border-background/15 p-4">
          <SheetTitle>
            <Logo
              variant="lockup-horizontal"
              className="h-8 origin-left scale-125 text-foreground"
            />
          </SheetTitle>
          <SheetClose asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-foreground hover:bg-background/10 hover:text-foreground"
              aria-label={tNav("closeMenu")}
            >
              <X />
            </Button>
          </SheetClose>
        </SheetHeader>
        <nav className="flex flex-col gap-1 px-1 py-3">
          {primaryLinks.map((link) => {
            const Icon = icons[link.icon];
            const active = isActive(pathname, link.href);

            return (
              <SheetClose key={link.href} asChild>
                <Link
                  href={link.href}
                  className={cn(
                    "items-center gap-3 rounded-md px-4 py-2.5 text-sm font-medium text-foreground transition",
                    active
                      ? "bg-background/10 hover:bg-background/15"
                      : "hover:bg-background/10",
                    link.mobileAppOnly ? "hidden mobile-app:flex" : "flex",
                  )}
                >
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  {tNav(link.labelKey)}
                  {link.dot ? <ModerationDot /> : null}
                </Link>
              </SheetClose>
            );
          })}
          {profileLink && role ? (
            <>
              <div className="mx-3 my-2 h-px bg-background/15" />
              <SheetClose asChild>
                <Link
                  href={`${profileLink.href}?redirect=${redirectParam}`}
                  className={
                    isActive(pathname, profileLink.href)
                      ? "flex items-center gap-3 rounded-md bg-background/10 px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-background/15"
                      : "flex items-center gap-3 rounded-md px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-background/10"
                  }
                >
                  <UserRound
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  {tNav("profile")}
                </Link>
              </SheetClose>
            </>
          ) : null}
        </nav>
        {role ? (
          <div className="border-t border-background/15 px-4 py-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {tNav("submit")}
            </p>
            <div className="flex flex-col gap-1">
              <SheetClose asChild>
                <Link
                  href="/submit"
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-background/10"
                >
                  <Plus className="size-4 text-primary" /> {tSubmit("title")}
                </Link>
              </SheetClose>
              <SheetClose asChild>
                <Link
                  href="/my-submissions"
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-background/10"
                >
                  <ClipboardList className="size-4 text-primary" />{" "}
                  {tSubmissions("title")}
                </Link>
              </SheetClose>
            </div>
          </div>
        ) : null}
        <ThemeToggle variant="mobile" />
        <div className="mt-auto flex flex-col gap-2 border-t border-background/15 p-4">
          {role ? (
            <form action={signOut}>
              <SubmitButton
                variant="ghost"
                className="w-full cursor-pointer justify-start text-destructive hover:bg-background/10 hover:text-destructive"
              >
                <LogOut className="size-4" />
                {tNav("logout")}
              </SubmitButton>
            </form>
          ) : online ? (
            <>
              <SheetClose asChild>
                <Button
                  asChild
                  variant="outline"
                  className="w-full border-background/20 bg-transparent text-foreground hover:bg-background/10 hover:text-foreground"
                >
                  <Link href="/login" prefetch={false}>
                    <LogIn className="size-4" />
                    {tNav("login")}
                  </Link>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button asChild className="w-full">
                  <Link href="/signup" prefetch={false}>
                    <Plus className="size-4" />
                    {tNav("signup")}
                  </Link>
                </Button>
              </SheetClose>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
