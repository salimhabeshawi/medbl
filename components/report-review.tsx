"use client";

import { useFormAction } from "@/components/use-form-action";
import {
  dismissReport,
  markReportDisputed,
  republishDisputedPoem,
} from "@/app/actions";
import { ActionError } from "@/components/action-error";
import { removePoem } from "@/app/[locale]/moderate/(staff)/actions";
import { BanSubmitter } from "@/components/ban-submitter";
import { ModerationDialog } from "@/components/moderation-dialog";
import type { Submitter } from "@/lib/removal";
import { Alert, AlertDescription } from "./ui/alert";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { LoadingSpinner } from "@/components/loading-spinner";
import { LocalizedDate } from "@/components/i18n/localized";
import { useTranslations } from "next-intl";

type Props = {
  id: string;
  poemTitle: string | null;
  poemId: string;
  poemStatus: string;
  formerStatus: string | null;
  reason: string;
  createdAt: string;
  /** The member who sent the poem in. */
  submitter: Submitter | null;
};

export function ReportReview({
  id,
  poemTitle,
  poemId,
  poemStatus,
  formerStatus,
  reason,
  createdAt,
  submitter,
}: Props) {
  const tMod = useTranslations("Moderate");
  const tRemoval = useTranslations("Removal");

  const [markState, markAction, markPending] = useFormAction(markReportDisputed);
  const [republishState, republishAction, republishPending] = useFormAction(republishDisputedPoem);
  const [dismissState, dismissAction, dismissPending] = useFormAction(dismissReport);

  const disputed = poemStatus === "disputed";

  return (
    <li className="rounded-xl border border-primary/15 bg-card p-6 shadow-sm">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h3 className="font-semibold">
          {tMod("poemLabel")}: <span className="font-normal">{poemTitle || tMod("unknownPoem")}</span>
          {disputed ? (
            <Badge variant="disputed" className="ml-2 align-middle">
              {tMod("disputedLabel")}
            </Badge>
          ) : null}
        </h3>
        <span className="shrink-0 text-xs text-muted-foreground">
          <LocalizedDate iso={createdAt} variant="numeric" />
        </span>
      </div>
      <p className="rounded-lg bg-accent/30 p-4 text-sm leading-6 text-muted-foreground">{reason}</p>

      <div className="mt-2 flex min-h-7 flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <a
          href={`/poems/${poemId}`}
          target="_blank"
          className="text-muted-foreground underline hover:text-foreground"
        >
          {tMod("viewPoem")}
        </a>
        <BanSubmitter submitter={submitter} />
      </div>

      {disputed ? (
        <div className="mt-4">
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>
              {tMod("disputedPoemAlert")}
            </AlertDescription>
          </Alert>
          <div className="grid gap-4 sm:grid-cols-2">
            <form action={republishAction}>
              <input type="hidden" name="report_id" value={id} />
              <Button
                type="submit"
                disabled={republishPending}
                variant="secondary"
              >
                {republishPending ? <LoadingSpinner /> : null}
                {republishPending
                  ? tMod("republishingEllipsis")
                  : formerStatus
                    ? tMod("republishAs", { status: formerStatus })
                    : tMod("republish")}
              </Button>
              {republishState.error ? (
                <Alert className="mt-2" variant="destructive">
                  <AlertDescription><ActionError error={republishState.error} /></AlertDescription>
                </Alert>
              ) : null}
            </form>
            <div>
              <ModerationDialog
                trigger={
                  <Button type="button" variant="destructive">
                    {tMod("removePoem")}
                  </Button>
                }
                title={tRemoval("removeTitle")}
                description={tRemoval("removeDesc")}
                confirmLabel={tMod("removePoem")}
                destructive
                reasonLabel={tRemoval("removeReason")}
                option={{ label: tRemoval("hideTitle"), hint: tRemoval("hideTitleHint") }}
                onConfirm={({ reason: why, option }) =>
                  removePoem({ poemId, reason: why, hideTitle: option })
                }
                done={() => tRemoval("removed")}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="mb-3 text-xs leading-5 text-muted-foreground">
            {tMod("reportChoiceDesc")}
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={markAction}>
              <input type="hidden" name="report_id" value={id} />
              <Button type="submit" disabled={markPending || dismissPending} variant="outline">
                {markPending ? <LoadingSpinner /> : null}
                {tMod("markDisputed")}
              </Button>
            </form>
            <form action={dismissAction}>
              <input type="hidden" name="report_id" value={id} />
              <Button type="submit" disabled={markPending || dismissPending} variant="ghost">
                {dismissPending ? <LoadingSpinner /> : null}
                {tMod("dismissReport")}
              </Button>
            </form>
          </div>
          {markState.error || dismissState.error ? (
            <Alert className="mt-3" variant="destructive">
              <AlertDescription>
                <ActionError error={(markState.error ?? dismissState.error)!} />
              </AlertDescription>
            </Alert>
          ) : null}
        </div>
      )}
    </li>
  );
}
