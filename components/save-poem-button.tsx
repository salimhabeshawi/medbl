"use client";

import { useEffect } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSavedPoems } from "@/components/use-saved-poems";
import { removeSavedPoem, savePoem, type SavedPoem } from "@/lib/saved-poems";

/**
 * Keeps a poem on this device for offline reading. Shown only in the app
 * installed on a phone or tablet (the `mobile-app` CSS variant). It never uses
 * the network, so it has no loading state. Needs a TooltipProvider above it.
 */
export function SavePoemButton({ poem }: { poem: Omit<SavedPoem, "savedAt"> }) {
  const t = useTranslations("Saved");
  const stored = useSavedPoems().find((item) => item.id === poem.id);
  const saved = Boolean(stored);
  const label = saved ? t("removePoem") : t("savePoem");

  // Opening a saved poem online refreshes the copy after a correction.
  const { id, number, slug, title, body, poetNameAm, attributionStatus } = poem;
  useEffect(() => {
    if (
      stored &&
      (stored.title !== title ||
        stored.body !== body ||
        stored.poetNameAm !== poetNameAm ||
        stored.attributionStatus !== attributionStatus ||
        (slug && stored.slug !== slug))
    ) {
      savePoem({ id, number, slug, title, body, poetNameAm, attributionStatus });
    }
  }, [stored, id, number, slug, title, body, poetNameAm, attributionStatus]);

  function toggle() {
    if (saved) {
      removeSavedPoem(poem.id);
      toast.success(t("removed"));
    } else if (savePoem(poem) === "saved") {
      toast.success(t("saved"));
    } else {
      toast.error(t("storageFull"));
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggle}
          aria-pressed={saved}
          aria-label={label}
          className={
            "hidden rounded-full border-border bg-card shadow-none transition hover:border-primary/60 hover:bg-accent mobile-app:inline-flex " +
            (saved ? "text-primary" : "text-secondary")
          }
        >
          <Bookmark
            className={saved ? "size-4 fill-current" : "size-4"}
            aria-hidden="true"
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
