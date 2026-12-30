"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ArrowLeft, Bookmark, Smartphone, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { AttributionBadge } from "@/components/attribution-badge";
import { EmptyState } from "@/components/empty-state";
import { ReadingToolbar } from "@/components/manuscript/reading-toolbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useIsOnline, useSavedPoems } from "@/components/use-saved-poems";
import { createClient } from "@/lib/supabase/client";
import {
  readSavedPoems,
  refreshSavedPoems,
  type SavedPoem,
} from "@/lib/saved-poems";

// The open poem is in the URL hash, so opening and leaving one never asks the
// server for anything and the phone's back button works.
function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const BATCH = 50;

/** Brings corrections in and drops poems that Medbl no longer publishes. */
async function syncWithPublished(): Promise<number> {
  const ids = readSavedPoems().map((poem) => poem.id);
  const supabase = createClient();
  let removed = 0;
  for (let start = 0; start < ids.length; start += BATCH) {
    const batch = ids.slice(start, start + BATCH);
    const { data, error } = await supabase
      .from("poems")
      .select(
        "id, poem_number, slug, title, body, attribution_status, poets(name_am)",
      )
      .in("id", batch);
    // Never read a failed request as "these poems were taken down".
    if (error || !data) return removed;
    removed += refreshSavedPoems(
      batch,
      data.map((poem) => {
        const poet = Array.isArray(poem.poets) ? poem.poets[0] : poem.poets;
        return {
          id: poem.id,
          number: poem.poem_number,
          slug: poem.slug,
          title: poem.title,
          body: poem.body,
          poetNameAm: poet?.name_am ?? "",
          attributionStatus: poem.attribution_status,
        };
      }),
    );
  }
  return removed;
}

export function SavedPoems() {
  const t = useTranslations("Saved");
  const poems = useSavedPoems();
  const online = useIsOnline();
  const openId = useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash.slice(1),
    () => "",
  );
  const openPoem = poems.find((poem) => poem.id === openId);

  useEffect(() => {
    if (!online) return;
    let cancelled = false;
    syncWithPublished()
      .then((removed) => {
        if (!cancelled && removed > 0) {
          toast.info(t("takenDown", { count: removed }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [online, t]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [openId]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Card className="mx-auto max-w-lg border border-border bg-card py-0 shadow-none ring-0 mobile-app:hidden">
        <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <Smartphone className="size-8 text-primary" aria-hidden="true" />
          <h2 className="text-2xl font-semibold">{t("title")}</h2>
          <p className="max-w-md text-sm leading-7 text-muted-foreground">
            {t("appOnly")}
          </p>
        </CardContent>
      </Card>

      <div className="hidden mobile-app:block">
        {online ? null : (
          <p
            role="status"
            className="mb-6 flex items-center gap-2 rounded-lg border border-primary/25 bg-accent/40 px-3 py-2 text-sm"
          >
            <WifiOff
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            {t("offlineBanner")}
          </p>
        )}
        {openPoem ? (
          <SavedPoemReader poem={openPoem} />
        ) : (
          <SavedPoemList poems={poems} />
        )}
      </div>
    </div>
  );
}

function SavedPoemList({ poems }: { poems: SavedPoem[] }) {
  const t = useTranslations("Saved");
  const tPoems = useTranslations("Poems");

  return (
    <>
      <h1 className="mb-3 text-3xl leading-tight font-semibold tracking-tight">
        {t("title")}
      </h1>
      <p className="mb-8 text-sm leading-7 text-muted-foreground">
        {t("subtitle")}
      </p>
      {poems.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDesc")} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {poems.map((poem) => (
            <li key={poem.id}>
              <a href={`#${poem.id}`} className="block h-full">
                <Card className="content-card h-full border-border bg-card shadow-none">
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-muted-foreground">
                      <span className="font-bold tabular-nums">
                        {poem.number != null ? `#${poem.number}` : null}
                      </span>
                      <Bookmark
                        className="size-4 fill-current text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <h2 className="font-sans text-base font-medium">
                      {poem.title}
                    </h2>
                    {poem.poetNameAm ? (
                      <p className="text-sm text-secondary">
                        {tPoems("by")} {poem.poetNameAm}
                      </p>
                    ) : null}
                    <p className="line-clamp-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                      {poem.body.trim()}
                    </p>
                  </CardContent>
                </Card>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SavedPoemReader({ poem }: { poem: SavedPoem }) {
  const t = useTranslations("Saved");
  const tPoems = useTranslations("Poems");

  return (
    <article>
      <a
        href="#"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("backToSaved")}
      </a>
      <Card className="gap-0 border border-border bg-card py-0 shadow-none ring-0">
        <CardHeader className="gap-3 border-b border-border bg-accent/45 px-5 py-5">
          {poem.number != null ? (
            <p className="text-2xl leading-none font-semibold tabular-nums text-muted-foreground">
              #{poem.number}
            </p>
          ) : null}
          <CardTitle className="text-3xl font-semibold leading-tight">
            {poem.title}
          </CardTitle>
          {poem.poetNameAm ? (
            <p className="text-sm text-secondary">
              {tPoems("by")} {poem.poetNameAm}
            </p>
          ) : null}
          <div>
            <AttributionBadge status={poem.attributionStatus} />
          </div>
        </CardHeader>
        <CardContent className="px-5 py-6">
          <div className="whitespace-pre-wrap text-center text-lg leading-9 [font-size:calc(1.125rem*var(--verse-scale,1))]">
            {poem.body}
          </div>
        </CardContent>
      </Card>
      <ReadingToolbar
        poemId={poem.id}
        poemNumber={poem.number}
        poemSlug={poem.slug}
        attributionStatus={poem.attributionStatus}
        title={poem.title}
        body={poem.body}
        poetNameAm={poem.poetNameAm}
        initialFavorited={false}
        initialFavoriteCount={0}
        canFavorite={false}
      />
    </article>
  );
}
