"use client";

import { useEffect } from "react";
import { Bookmark, RotateCw, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useSavedPoems } from "@/components/use-saved-poems";
import { safeRedirectPath } from "@/lib/safe-redirect";

/** The page the reader was opening, which the service worker put in `?from=`. */
function returnToRequestedPage() {
  const from = new URLSearchParams(window.location.search).get("from");
  const target = safeRedirectPath(from, "/home");
  window.location.replace(target.startsWith("/offline") ? "/home" : target);
}

export function OfflineNotice() {
  const t = useTranslations("Offline");
  const savedCount = useSavedPoems().length;

  // Only when the device reports a change. navigator.onLine is also true on a
  // Wi-Fi network without internet, where returning at once would loop.
  useEffect(() => {
    window.addEventListener("online", returnToRequestedPage);
    return () => window.removeEventListener("online", returnToRequestedPage);
  }, []);

  return (
    <div className="mx-auto flex max-w-lg flex-col px-4 py-12 sm:py-20">
      <Card className="border-primary/15 shadow-sm">
        <CardContent className="flex flex-col items-center gap-4 px-6 py-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <WifiOff className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="text-sm leading-7 text-muted-foreground">
            {t("description")}
          </p>
          <p className="hidden text-sm leading-7 mobile-app:block">
            {savedCount > 0 ? t("savedHint") : t("nothingSavedHint")}
          </p>
          <div className="mt-2 flex w-full flex-col gap-3">
            {savedCount > 0 ? (
              // A plain link: in-app navigation would ask the server first.
              <Button
                asChild
                size="lg"
                className="hidden w-full mobile-app:inline-flex"
              >
                <a href="/saved">
                  <Bookmark aria-hidden="true" />
                  {t("readSaved", { count: savedCount })}
                </a>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={returnToRequestedPage}
            >
              <RotateCw aria-hidden="true" />
              {t("retry")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
