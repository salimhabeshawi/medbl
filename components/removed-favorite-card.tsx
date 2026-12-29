"use client";

import { useTransition } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { clearRemovedFavorite } from "@/app/actions";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type RemovedFavorite = {
  id: string;
  number: number;
  /** Null when there was none, or a moderator hid it. */
  title: string | null;
  poetName: string | null;
};

/** Where a favorite used to be. Says that the poem is gone, never what it said. */
export function RemovedFavoriteCard({ poem }: { poem: RemovedFavorite }) {
  const t = useTranslations("Favorites");
  const tPoems = useTranslations("Poems");
  const tCommon = useTranslations("Common");
  const { forgetNotice } = useSession();
  const [pending, startTransition] = useTransition();
  const title = poem.title ?? t("removedUntitled", { number: poem.number });

  function clear() {
    startTransition(async () => {
      const { ok } = await clearRemovedFavorite(poem.id).catch(() => ({ ok: false }));
      if (ok) forgetNotice();
      else toast.error(tCommon("connectionError"));
    });
  }

  return (
    <Card className="border border-dashed border-border bg-transparent py-0 shadow-none ring-0">
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1 text-muted-foreground">
          <p className="break-words font-medium">{title}</p>
          {poem.poetName ? <p className="text-sm">{tPoems("by")} {poem.poetName}</p> : null}
          <p className="pt-2 text-sm">{t("removedNote")}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mt-1 -mr-1 shrink-0 text-muted-foreground"
          disabled={pending}
          onClick={clear}
          aria-label={t("removedClear", { title })}
          title={t("removedClear", { title })}
        >
          {pending ? <LoadingSpinner /> : <X aria-hidden="true" />}
        </Button>
      </CardContent>
    </Card>
  );
}
