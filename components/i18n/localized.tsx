"use client";

import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/empty-state";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type TranslationValues = Record<string, string | number | Date>;

/**
 * Renders a translated string from the live client-side NextIntlClientProvider
 * context. Using this inside Server Components lets the entire page stay SSR'd
 * in the initial cookie locale while switching instantaneously on toggle.
 */
export function T({
  ns,
  k,
  values,
}: {
  ns: string;
  k: string;
  values?: TranslationValues;
}) {
  const t = useTranslations(ns);
  return <>{values ? t(k, values) : t(k)}</>;
}

/**
 * Renders a bilingual category label according to the live client locale.
 */
export function LocalizedCategory({
  nameAm,
  nameEn,
  fallback,
}: {
  nameAm?: string | null;
  nameEn?: string | null;
  fallback?: string;
}) {
  const locale = useLocale();
  const label =
    locale === "am" ? nameAm || nameEn : nameEn || nameAm;
  return <>{label || fallback || ""}</>;
}

/**
 * Formats an ISO date string according to the live client locale.
 */
export function LocalizedDate({
  iso,
  variant = "medium",
}: {
  iso: string;
  variant?: "medium" | "numeric";
}) {
  const locale = useLocale();
  const date = new Date(iso);
  if (variant === "numeric") {
    return (
      <>
        {new Intl.DateTimeFormat(locale === "am" ? "am-ET" : "en-US", {
          year: "numeric",
          month: "numeric",
          day: "numeric",
          timeZone: "Africa/Addis_Ababa",
        }).format(date)}
      </>
    );
  }
  return (
    <>
      {new Intl.DateTimeFormat(locale === "am" ? "am-ET" : "en-US", {
        dateStyle: "medium",
        timeZone: "Africa/Addis_Ababa",
      }).format(date)}
    </>
  );
}

/**
 * EmptyState wrapper that translates title/description live on the client.
 */
export function LocalizedEmptyState({
  ns,
  titleKey,
  descKey,
  descText,
}: {
  ns: string;
  titleKey: string;
  descKey?: string;
  descText?: string;
}) {
  const t = useTranslations(ns);
  return (
    <EmptyState
      title={t(titleKey)}
      description={descKey ? t(descKey) : descText}
    />
  );
}

/**
 * Translates "moreInCategory" with a live bilingual category name.
 */
export function LocalizedMoreInCategory({
  nameAm,
  nameEn,
}: {
  nameAm?: string | null;
  nameEn?: string | null;
}) {
  const locale = useLocale();
  const tPoems = useTranslations("Poems");
  const category =
    (locale === "am" ? nameAm || nameEn : nameEn || nameAm) ?? "";
  return <>{tPoems("moreInCategory", { category })}</>;
}

/**
 * Translates Submit.ownIntro with a fallback linked poet label.
 */
export function LocalizedOwnIntro({ poetName }: { poetName?: string | null }) {
  const tSubmit = useTranslations("Submit");
  return (
    <>
      {tSubmit("ownIntro", {
        poet: poetName || tSubmit("linkedPoet"),
      })}
    </>
  );
}

/**
 * Translates MySubmissions.proposedPoet or fallback unknownPoet label.
 */
export function LocalizedSubmissionPoet({
  proposedNameAm,
  poetName,
}: {
  proposedNameAm?: string | null;
  poetName?: string | null;
}) {
  const tSubs = useTranslations("MySubmissions");
  if (proposedNameAm) {
    return <>{tSubs("proposedPoet", { name: proposedNameAm })}</>;
  }
  return <>{poetName || tSubs("unknownPoet")}</>;
}

/**
 * Pagination bar whose Previous/Next/pageOf labels switch live on toggle.
 */
export function LocalizedPagination({
  page,
  totalPages,
  prevHref,
  nextHref,
  items,
}: {
  page: number;
  totalPages: number;
  prevHref?: string;
  nextHref?: string;
  items: Array<{ type: "ellipsis"; key: string } | { type: "page"; page: number; href: string }>;
}) {
  const tCommon = useTranslations("Common");
  const previousLabel = tCommon("previous");
  const nextLabel = tCommon("next");

  return (
    <>
      <Pagination className="mt-8">
        <PaginationContent className="flex-wrap">
          <PaginationItem>
            {prevHref ? (
              <PaginationPrevious
                href={prevHref}
                text={previousLabel}
                aria-label={previousLabel}
              />
            ) : (
              <PaginationPrevious
                text={previousLabel}
                aria-label={previousLabel}
                aria-disabled="true"
                className="pointer-events-none opacity-50"
              />
            )}
          </PaginationItem>

          {items.map((item) =>
            item.type === "ellipsis" ? (
              <PaginationItem key={item.key}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={item.page}>
                <PaginationLink
                  href={item.href}
                  isActive={item.page === page}
                  aria-label={tCommon("pageOf", {
                    page: item.page,
                    total: totalPages,
                  })}
                >
                  {item.page}
                </PaginationLink>
              </PaginationItem>
            ),
          )}

          <PaginationItem>
            {nextHref ? (
              <PaginationNext
                href={nextHref}
                text={nextLabel}
                aria-label={nextLabel}
              />
            ) : (
              <PaginationNext
                text={nextLabel}
                aria-label={nextLabel}
                aria-disabled="true"
                className="pointer-events-none opacity-50"
              />
            )}
          </PaginationItem>
        </PaginationContent>
      </Pagination>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        {tCommon("pageOf", {
          page: Math.min(page, totalPages),
          total: totalPages,
        })}
      </p>
    </>
  );
}
