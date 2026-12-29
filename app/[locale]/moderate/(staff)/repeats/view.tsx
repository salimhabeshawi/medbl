"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { dismissRepeat, markAsCopy, removePoem } from "../actions";
import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";
import { ListPagination } from "@/components/list-pagination";
import { ModerationDialog } from "@/components/moderation-dialog";
import { RepeatCompare } from "@/components/repeat-compare";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { QUEUE_PAGE_SIZE, pageHref } from "@/lib/paging";
import type { RepeatPair, RepeatPoem } from "@/lib/repeats";
import { poemPath } from "@/lib/seo/urls";

/** Heading, shared by the page and its loading state. */
export function RepeatsFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <BackLink fallbackHref="/moderate"><T ns="Moderate" k="backModeration" /></BackLink>
      <h2 className="mb-2 font-serif text-2xl font-semibold"><T ns="Repeats" k="heading" /></h2>
      <p className="mb-6 text-sm leading-6 text-muted-foreground"><T ns="Repeats" k="intro" /></p>
      {children}
    </div>
  );
}

export function PairList({ pairs, page }: { pairs: RepeatPair[]; page: number }) {
  return (
    <>
      <ul className="flex flex-col gap-4">
        {pairs.map((pair) => <PairCard key={`${pair.older.id}-${pair.newer.id}`} pair={pair} />)}
      </ul>
      <ListPagination
        page={page}
        totalPages={Math.ceil(Number(pairs[0]?.total_count ?? 0) / QUEUE_PAGE_SIZE)}
        href={pageHref("/moderate/repeats")}
      />
    </>
  );
}

function PairCard({ pair: { older, newer, kind, percent } }: { pair: RepeatPair }) {
  const t = useTranslations("Repeats");
  const nameOf = (poem: RepeatPoem) => `#${poem.number} ${poem.title}`;
  return (
    <li>
      <Card className="border-border bg-card py-0 shadow-none">
        <CardContent className="space-y-4 p-4">
          <p className="text-sm font-medium">
            {t(`pair_${kind}`, { newer: newer.number, older: older.number, percent })}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Side poem={older} />
            <Side poem={newer} />
          </div>
          <div className="flex flex-wrap gap-2">
            <RepeatCompare
              text={{ poemId: newer.id }}
              other={{ source: "poem", id: older.id }}
              newLabel={nameOf(newer)}
              oldLabel={nameOf(older)}
            />
            <ModerationDialog
              trigger={<Button type="button" variant="outline" size="sm">{t("markCopy")}</Button>}
              title={t("markCopyTitle", { copy: newer.number, original: older.number })}
              description={t("markCopyDesc")}
              confirmLabel={t("markCopy")}
              onConfirm={() => markAsCopy(newer.id, older.id)}
              done={() => t("marked")}
            />
            <ModerationDialog
              trigger={<Button type="button" variant="ghost" size="sm">{t("different")}</Button>}
              title={t("differentTitle")}
              description={t("differentDesc")}
              confirmLabel={t("different")}
              onConfirm={() => dismissRepeat(newer.id, older.id)}
              done={() => t("dismissed")}
            />
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

function Side({ poem }: { poem: RepeatPoem }) {
  const t = useTranslations("Removal");
  const tPoets = useTranslations("Poets");
  return (
    <div className="flex min-w-0 items-start justify-between gap-2 rounded-lg border border-border/70 p-3">
      <div className="min-w-0 space-y-1 text-sm">
        <a
          href={poemPath({ number: poem.number, slug: poem.slug })}
          target="_blank"
          rel="noopener"
          className="font-semibold break-words text-primary underline underline-offset-4"
        >
          #{poem.number} {poem.title}
        </a>
        <p className="break-words text-muted-foreground">{poem.poet}</p>
        <p className="text-xs text-muted-foreground">
          {tPoets("readCount", { count: poem.views })} · {tPoets("likeCount", { count: poem.likes })}
        </p>
      </div>
      <ModerationDialog
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 text-destructive hover:text-destructive"
            aria-label={`${t("removePoem")} #${poem.number}`}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        }
        title={`${t("removeTitle")} #${poem.number}`}
        description={t("removeDesc")}
        confirmLabel={t("removePoem")}
        destructive
        reasonLabel={t("removeReason")}
        onConfirm={({ reason }) => removePoem({ poemId: poem.id, reason, hideTitle: false })}
        done={() => t("removed")}
      />
    </div>
  );
}
