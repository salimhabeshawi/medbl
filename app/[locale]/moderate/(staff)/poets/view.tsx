"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, BadgeX, Combine, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { setPoetVerified } from "../actions";
import { POET_FILTERS, type PoetFilter } from "./filter";
import { DashboardHeader, FilterBar, PanelList, PanelRow } from "@/components/dashboard/parts";
import { LocalizedDate } from "@/components/i18n/localized";
import { LinkPending } from "@/components/link-pending";
import { ListPagination } from "@/components/list-pagination";
import { ListSearch } from "@/components/list-search";
import { ModerationDialog } from "@/components/moderation-dialog";
import { PoetEditForm } from "@/components/poet-edit-form";
import { PoetJoinDialog } from "@/components/poet-join-dialog";
import { VerifiedBadge } from "@/components/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { QUEUE_PAGE_SIZE } from "@/lib/paging";
import type { StaffPoet } from "@/lib/removal";
import { poetPath } from "@/lib/seo/urls";

function hrefOf({ q, filter, page }: { q: string; filter: PoetFilter; page: number }): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (filter !== "all") params.set("show", filter);
  if (page > 1) params.set("page", String(page));
  return `/moderate/poets${params.size ? `?${params}` : ""}`;
}

/** Heading, search, and filter, shared by the page and its loading state. */
export function PoetsFrame({ q, filter, children }: { q: string; filter: PoetFilter; children: React.ReactNode }) {
  const t = useTranslations("StaffPoets");
  return (
    <div>
      <DashboardHeader title={t("heading")} intro={t("intro")} />
      <ListSearch value={q} placeholderKey={{ ns: "StaffPoets", k: "search" }} />
      <FilterBar aria-label={t("filter")} className="mt-3 mb-6">
        {POET_FILTERS.map((option) => (
          <Button key={option} asChild size="sm" variant={option === filter ? "default" : "ghost"}>
            <Link
              href={hrefOf({ q, filter: option, page: 1 })}
              aria-current={option === filter ? "true" : undefined}
              className="relative"
            >
              {t(`show_${option}`)}
              <LinkPending />
            </Link>
          </Button>
        ))}
      </FilterBar>
      {children}
    </div>
  );
}

export function PoetList({
  poets,
  q,
  filter,
  page,
}: {
  poets: StaffPoet[];
  q: string;
  filter: PoetFilter;
  page: number;
}) {
  return (
    <>
      <PanelList>
        {poets.map((poet) => <StaffPoetRow key={poet.id} poet={poet} />)}
      </PanelList>
      <ListPagination
        page={page}
        totalPages={Math.ceil(Number(poets[0]?.total_count ?? 0) / QUEUE_PAGE_SIZE)}
        href={(target) => hrefOf({ q, filter, page: target })}
      />
    </>
  );
}

function StaffPoetRow({ poet }: { poet: StaffPoet }) {
  const t = useTranslations("StaffPoets");
  const tPoets = useTranslations("Poets");
  const [editing, setEditing] = useState(false);

  return (
    <PanelRow
      actions={
        poet.is_folk ? (
            <p className="shrink-0 text-xs text-muted-foreground">{t("folkNote")}</p>
          ) : (
            <>
              <ModerationDialog
                trigger={
                  <Button type="button" variant={poet.reverify_since ? "default" : "outline"} size="sm">
                    {poet.verified ? <BadgeX aria-hidden="true" /> : <BadgeCheck aria-hidden="true" />}
                    {t(poet.verified ? "unverify" : "verify")}
                  </Button>
                }
                title={t(poet.verified ? "unverifyTitle" : "verifyTitle", { name: poet.name_am })}
                description={t(poet.verified ? "unverifyDesc" : "verifyDesc")}
                confirmLabel={t(poet.verified ? "unverify" : "verify")}
                onConfirm={() => setPoetVerified(poet.id, !poet.verified)}
                done={() => t(poet.verified ? "unverified" : "verified")}
              />
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil aria-hidden="true" />
                {t("edit")}
              </Button>
              <PoetJoinDialog
                poet={poet}
                trigger={
                  <Button type="button" variant="ghost" size="sm">
                    <Combine aria-hidden="true" />
                    {t("join")}
                  </Button>
                }
              />
            </>
        )
      }
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold break-words">
          <Link href={poetPath(poet.slug)} className="hover:underline">{poet.name_am}</Link>
          {poet.verified ? <VerifiedBadge /> : null}
        </h2>
        {poet.name_en ? <p className="text-sm break-words text-muted-foreground">{poet.name_en}</p> : null}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>{tPoets("poemCount", { count: Number(poet.poem_count) })}</span>
          {poet.is_member ? <Badge variant="outline">{t("member")}</Badge> : null}
          {poet.reverify_since ? (
            <Badge variant="outline" className="border-destructive/40 text-destructive">
              {t("paused")} <LocalizedDate iso={poet.reverify_since} variant="numeric" />
            </Badge>
          ) : null}
        </div>
      </div>
      <Sheet open={editing} onOpenChange={setEditing}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader className="pr-10">
            <SheetTitle className="text-lg">{t("editTitle")}</SheetTitle>
            <SheetDescription>{t("editDesc")}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <PoetEditForm
              poet={poet}
              onSaved={() => {
                setEditing(false);
                toast.success(t("saved"));
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </PanelRow>
  );
}
