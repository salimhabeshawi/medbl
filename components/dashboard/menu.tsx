"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  ArchiveX,
  ChartLine,
  Copy,
  ExternalLink,
  Feather,
  FileCheck2,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Tags,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { useTranslations } from "next-intl";
import { signOut } from "@/app/actions";
import { Logo } from "@/components/brand/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { LinkPending } from "@/components/link-pending";
import { LoadingSpinner } from "@/components/loading-spinner";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { usePublicPathname } from "@/components/use-public-pathname";

type Props = { isSuperAdmin: boolean; pendingSubmissions: number; openReports: number };
type Item = { href: string; label: string; icon: LucideIcon; count?: number };

const ROW =
  "relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:min-h-10";

/** The dashboard's menu: beside the page on wide screens, behind a button below that. */
export function DashboardMenu(props: Props) {
  const tNav = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="dark dashboard-menu sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 overflow-y-auto px-3 py-5 lg:flex">
        <Brand />
        <Contents {...props} />
      </aside>

      <div className="dark dashboard-menu sticky top-0 z-40 flex h-14 items-center justify-between px-4 lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-lg" className="size-11" aria-label={tNav("menu")}>
              <Menu className="size-5" aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            showCloseButton={false}
            aria-describedby={undefined}
            className="dark dashboard-menu w-72 max-w-[85vw] gap-5 overflow-y-auto border-0 px-3 py-3"
          >
            <SheetTitle className="sr-only">{tNav("menu")}</SheetTitle>
            <div className="flex items-center justify-between">
              <Brand onNavigate={() => setOpen(false)} />
              <SheetClose asChild>
                <Button variant="ghost" size="icon-lg" className="size-11" aria-label={tNav("closeMenu")}>
                  <X className="size-5" aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
            <Contents {...props} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/moderate"
      onClick={onNavigate}
      className="ml-1 inline-flex w-fit rounded-md px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Logo className="h-9 text-foreground" />
    </Link>
  );
}

function Contents({
  isSuperAdmin,
  pendingSubmissions,
  openReports,
  onNavigate,
}: Props & { onNavigate?: () => void }) {
  const t = useTranslations("Moderate");
  const tAudit = useTranslations("Audit");
  const pathname = usePublicPathname();

  const groups: { title?: string; items: Item[] }[] = [
    { items: [{ href: "/moderate", label: t("overview"), icon: LayoutDashboard }] },
    {
      title: t("groupReview"),
      items: [
        {
          href: "/moderate/submissions",
          label: t("submissionsTab"),
          icon: FileCheck2,
          count: pendingSubmissions,
        },
        { href: "/moderate/reports", label: t("reportsTab"), icon: Flag, count: openReports },
        { href: "/moderate/repeats", label: t("repeatsTab"), icon: Copy },
      ],
    },
    {
      title: t("groupCollection"),
      items: [
        { href: "/moderate/poets", label: t("poetsTab"), icon: Feather },
        { href: "/moderate/categories", label: t("categoriesTab"), icon: Tags },
        { href: "/moderate/removed", label: t("removedTab"), icon: ArchiveX },
      ],
    },
    {
      title: t("groupControl"),
      items: [
        { href: "/moderate/audit", label: tAudit("nav"), icon: ScrollText },
        ...(isSuperAdmin
          ? [
              { href: "/moderate/admins", label: t("adminsTab"), icon: UsersRound },
              { href: "/moderate/stats", label: t("statsTab"), icon: ChartLine },
            ]
          : []),
      ],
    },
  ];

  return (
    <>
      <nav aria-label={t("dashboardTitle")} className="flex flex-col gap-5">
        {groups.map(({ title, items }) => (
          <div key={title ?? "top"}>
            {title ? <p className="mb-1 px-3 text-xs text-muted-foreground/80">{title}</p> : null}
            <ul className="flex flex-col gap-0.5">
              {items.map(({ href, label, icon: Icon, count }) => {
                const active =
                  pathname === href || (href !== "/moderate" && pathname.startsWith(`${href}/`));
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(ROW, active && "bg-foreground/10 font-semibold text-foreground")}
                    >
                      <Icon
                        className={cn("size-4.5 shrink-0", active && "text-primary")}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 grow">{label}</span>
                      {count ? (
                        <span className="rounded-md bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground tabular-nums">
                          {count}
                        </span>
                      ) : null}
                      <LinkPending />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto border-t border-border pt-4">
        <Link href="/home" className={ROW}>
          <ExternalLink className="size-4.5 shrink-0" aria-hidden="true" />
          {t("viewSite")}
        </Link>
        <form action={signOut}>
          <SignOut />
        </form>
        <div className="mt-3 flex items-center justify-between gap-2 px-3">
          <span className="text-xs text-muted-foreground">
            {t(isSuperAdmin ? "roleSuperAdmin" : "roleModerator")}
          </span>
          <span className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </span>
        </div>
      </div>
    </>
  );
}

function SignOut() {
  const { pending } = useFormStatus();
  const tNav = useTranslations("Nav");
  return (
    <button type="submit" disabled={pending} className={ROW}>
      {pending ? (
        <LoadingSpinner className="size-4.5" />
      ) : (
        <LogOut className="size-4.5 shrink-0" aria-hidden="true" />
      )}
      {tNav("logout")}
    </button>
  );
}
