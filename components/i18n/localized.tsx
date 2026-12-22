"use client";

import { useTranslations } from "next-intl";
import { useLocaleSwitch } from "@/components/locale-provider";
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

// Module-level formatters avoid re-allocating Intl.DateTimeFormat on every
// locale toggle or list render.
const DATE_FORMATTERS = {
  am: {
    medium: new Intl.DateTimeFormat("am-ET", {
      dateStyle: "medium",
      timeZone: "Africa/Addis_Ababa",
    }),
    numeric: new Intl.DateTimeFormat("am-ET", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      timeZone: "Africa/Addis_Ababa",
    }),
  },
  en: {
    medium: new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeZone: "Africa/Addis_Ababa",
    }),
    numeric: new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      timeZone: "Africa/Addis_Ababa",
    }),
  },
} as const;

function FormattedT({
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
 * Renders a translated string from the live client-side locale context.
 * Plain strings without ICU syntax are resolved in O(1) directly from the
 * in-memory dictionary (zero IntlMessageFormat compilation on toggle).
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
  const { messages } = useLocaleSwitch();
  const raw = messages?.[ns]?.[k];
  if (!values && typeof raw === "string" && !raw.includes("{")) {
    return <>{raw}</>;
  }
  return <FormattedT ns={ns} k={k} values={values} />;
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
  const { locale } = useLocaleSwitch();
  const label = locale === "am" ? nameAm || nameEn : nameEn || nameAm;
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
  const { locale } = useLocaleSwitch();
  const formatter = DATE_FORMATTERS[locale === "en" ? "en" : "am"][variant];
  return <>{formatter.format(new Date(iso))}</>;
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
  const { locale } = useLocaleSwitch();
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
  items: Array<
    | { type: "ellipsis"; key: string }
    | { type: "page"; page: number; href: string }
  >;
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
