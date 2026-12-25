"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { useFormatter } from "next-intl";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { bucketLabel } from "@/lib/stats/format";
import { useStatsLabels } from "./use-stats-labels";

export function StatsError() {
  const { t } = useStatsLabels();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Alert variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{t("errorTitle")}</AlertTitle>
      <AlertDescription>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          disabled={pending}
          onClick={() => startTransition(() => router.refresh())}
        >
          {pending ? <LoadingSpinner /> : null}
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export function StatsAsOf({ iso }: { iso: string }) {
  const { t } = useStatsLabels();
  const format = useFormatter();
  return (
    <p className="mt-8 text-xs text-muted-foreground">
      {t("asOf", {
        time: format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short", calendar: "gregory" }),
      })}
    </p>
  );
}

export function TrackingNotice({ since }: { since: string | null }) {
  const { t, locale } = useStatsLabels();
  return (
    <p className="mb-4 rounded-lg border border-border bg-accent/40 px-4 py-3 text-sm leading-6">
      {since ? t("trackingSince", { date: bucketLabel(since, "day", locale) }) : t("trackingNotStarted")}
    </p>
  );
}
