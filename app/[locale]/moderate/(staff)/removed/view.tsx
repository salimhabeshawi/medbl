"use client";

import { Eraser, RotateCcw, Trash2, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { eraseRemovedPoem, removeMemberPoems, restorePoem, unbanMember } from "../actions";
import { DashboardHeader, PanelList, PanelRow } from "@/components/dashboard/parts";
import { LocalizedDate, T } from "@/components/i18n/localized";
import { ListPagination } from "@/components/list-pagination";
import { ModerationDialog } from "@/components/moderation-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BannedMember, RemovedPoem } from "@/lib/removal";

export const PAGE_SIZE = 20;

export function RemovedFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DashboardHeader
        title={<T ns="Moderate" k="removedTab" />}
        intro={<T ns="Removal" k="pageIntro" />}
      />
      {children}
    </div>
  );
}

const Heading = ({ k }: { k: "poemsHeading" | "membersHeading" }) => (
  <h2 className="skeleton-keep mb-3 text-base font-semibold"><T ns="Removal" k={k} /></h2>
);

export type RemovedData = {
  poems: RemovedPoem[];
  page: number;
  members: BannedMember[];
};

/** Everything that can still be undone, and what no longer can. */
export function RemovedView({ poems, page, members }: RemovedData) {
  return (
    <>
      <section className="mb-10">
        <Heading k="poemsHeading" />
        {poems.length > 0 ? (
          <PanelList>
            {poems.map((poem) => <RemovedPoemRow key={poem.id} poem={poem} />)}
          </PanelList>
        ) : (
          <p className="rounded-xl border border-border bg-card px-4 py-4 text-sm text-muted-foreground sm:px-6"><T ns="Removal" k="noPoems" /></p>
        )}
        <ListPagination
          page={page}
          totalPages={Math.ceil(Number(poems[0]?.total_count ?? 0) / PAGE_SIZE)}
          href={(target) => `/moderate/removed${target > 1 ? `?page=${target}` : ""}`}
        />
      </section>
      <section>
        <Heading k="membersHeading" />
        {members.length > 0 ? (
          <PanelList>
            {members.map((member) => <BannedMemberRow key={member.id} member={member} />)}
          </PanelList>
        ) : (
          <p className="rounded-xl border border-border bg-card px-4 py-4 text-sm text-muted-foreground sm:px-6"><T ns="Removal" k="noMembers" /></p>
        )}
      </section>
    </>
  );
}

function RemovedPoemRow({ poem }: { poem: RemovedPoem }) {
  const t = useTranslations("Removal");
  const poet = poem.poet_name_am ?? poem.poet_name_en;
  return (
    <PanelRow
      actions={
        poem.restorable_until ? (
            <>
              <ModerationDialog
                trigger={
                  <Button type="button" variant="outline" size="sm">
                    <RotateCcw aria-hidden="true" />
                    {t("restore")}
                  </Button>
                }
                title={t("restoreTitle")}
                description={t("restoreDesc")}
                confirmLabel={t("restore")}
                onConfirm={() => restorePoem(poem.id)}
                done={() => t("restored")}
              />
              <ModerationDialog
                trigger={
                  <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                    <Eraser aria-hidden="true" />
                    {t("erase")}
                  </Button>
                }
                title={t("eraseTitle")}
                description={t("eraseDesc")}
                confirmLabel={t("erase")}
                destructive
                onConfirm={() => eraseRemovedPoem(poem.id)}
                done={() => t("erased")}
              />
            </>
          ) : null
      }
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold">
            #{poem.poem_number} {poem.title ?? ""}
          </h3>
          {poem.title && poem.title_hidden ? <Badge variant="outline">{t("titleHidden")}</Badge> : null}
          {poem.removed_with_ban ? <Badge variant="outline">{t("withBan")}</Badge> : null}
        </div>
        {poet ? <p className="text-sm text-secondary">{poet}</p> : null}
        <p className="text-sm break-words text-muted-foreground">{poem.reason}</p>
        <p className="text-xs text-muted-foreground">
          {poem.restorable_until ? (
            <>{t("restorableUntil")} <LocalizedDate iso={poem.restorable_until} /></>
          ) : (
            t("erasedNote")
          )}
          {Number(poem.favorites_count) > 0 ? (
            <> · {t("favoritesCount", { count: Number(poem.favorites_count) })}</>
          ) : null}
        </p>
      </div>
    </PanelRow>
  );
}

function BannedMemberRow({ member }: { member: BannedMember }) {
  const t = useTranslations("Removal");
  const restorable = Number(member.restorable_count);
  return (
    <PanelRow
      actions={
        <>
            {Number(member.poems_count) > 0 ? (
              <ModerationDialog
                trigger={
                  <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                    <Trash2 aria-hidden="true" />
                    {t("removeTheirPoems")}
                  </Button>
                }
                title={t("removeTheirPoemsTitle", { count: Number(member.poems_count) })}
                description={t("banOptionHint")}
                confirmLabel={t("removeTheirPoems")}
                destructive
                reasonLabel={t("removeReason")}
                onConfirm={({ reason }) => removeMemberPoems({ userId: member.id, reason })}
                done={(count) => t("removedCount", { count })}
              />
            ) : null}
            <ModerationDialog
              trigger={
                <Button type="button" variant="outline" size="sm">
                  <UserCheck aria-hidden="true" />
                  {t("unban")}
                </Button>
              }
              title={t("unbanTitle")}
              description={t("unbanDesc")}
              confirmLabel={t("unban")}
              option={
                restorable > 0
                  ? { label: t("unbanOption", { count: restorable }), hint: t("unbanOptionHint") }
                  : undefined
              }
              onConfirm={({ option }) => unbanMember({ userId: member.id, restorePoems: option })}
              done={(count) => (count > 0 ? t("unbannedWithPoems", { count }) : t("unbanned"))}
            />
          </>
      }
    >
      <div className="space-y-1">
        <h3 className="text-base font-semibold">
          {member.poet_name_am ?? member.poet_name_en ?? t("memberWithoutName")}
        </h3>
        {member.reason ? (
          <p className="text-sm break-words text-muted-foreground">{member.reason}</p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {t("bannedOn")} <LocalizedDate iso={member.banned_at} />
          {Number(member.poems_count) > 0 ? (
            <> · {t("publishedCount", { count: Number(member.poems_count) })}</>
          ) : null}
        </p>
      </div>
    </PanelRow>
  );
}
