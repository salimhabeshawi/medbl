"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { loadPoemForEdit, removePoem } from "@/app/[locale]/moderate/(staff)/actions";
import { ModerationDialog } from "@/components/moderation-dialog";
import { PoemEditForm } from "@/components/poem-edit-form";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useSession } from "@/components/session-provider";
import { useIsLoadingView } from "@/components/skeletonize";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { isModerator } from "@/lib/roles";

/**
 * Edit and Remove for moderators. The page is stored once for everyone, so this
 * appears in the browser; the actions check the role again.
 */
export function PoemStaffMenu({ poemId }: { poemId: string }) {
  const t = useTranslations("Removal");
  const tErrors = useTranslations("ActionErrors");
  const { user } = useSession();
  const loading = useIsLoadingView();
  const router = useRouter();
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadPoemForEdit>>>(null);
  const [opening, startOpening] = useTransition();
  if (loading || !user || !isModerator(user.role)) return null;

  function edit() {
    startOpening(async () => {
      const next = await loadPoemForEdit(poemId).catch(() => null);
      if (next) setLoaded(next);
      else toast.error(tErrors("poemGone"));
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" disabled={opening} onClick={edit}>
        {opening ? <LoadingSpinner /> : <Pencil aria-hidden="true" />}
        {t("editPoem")}
      </Button>
      <ModerationDialog
        trigger={
          <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
            <Trash2 aria-hidden="true" />
            {t("removePoem")}
          </Button>
        }
        title={t("removeTitle")}
        description={t("removeDesc")}
        confirmLabel={t("removePoem")}
        destructive
        reasonLabel={t("removeReason")}
        option={{ label: t("hideTitle"), hint: t("hideTitleHint") }}
        onConfirm={async ({ reason, option }) => {
          const result = await removePoem({ poemId, reason, hideTitle: option });
          if (result.ok) router.push("/moderate/removed");
          return result;
        }}
        done={() => t("removed")}
      />
      <Sheet open={loaded !== null} onOpenChange={(open) => !open && setLoaded(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader className="pr-10">
            <SheetTitle className="font-serif text-lg">{t("editPoemTitle")}</SheetTitle>
            <SheetDescription>{t("editPoemDesc")}</SheetDescription>
          </SheetHeader>
          {loaded ? (
            <div className="px-4 pb-6">
              <PoemEditForm
                {...loaded}
                onSaved={() => {
                  setLoaded(null);
                  toast.success(t("poemSaved"));
                }}
              />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
