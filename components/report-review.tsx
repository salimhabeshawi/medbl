"use client";

import { AlertTriangle, Clock } from "lucide-react";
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
import { Panel, PanelBody, PanelFooter, PanelHeader } from "./dashboard/parts";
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
  const error = disputed ? republishState.error : (markState.error ?? dismissState.error);

  return (
    <li>
      <Panel>
        <PanelHeader>
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h2 className="min-w-0 text-lg leading-snug font-semibold break-words">
              {poemTitle || tMod("unknownPoem")}
              {disputed ? (
                <Badge variant="disputed" className="ml-2 align-middle">
                  {tMod("disputedLabel")}
                </Badge>
              ) : null}
            </h2>
            <BanSubmitter submitter={submitter} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              <LocalizedDate iso={createdAt} variant="numeric" />
            </span>
            <a
              href={`/poems/${poemId}`}
              target="_blank"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {tMod("viewPoem")}
            </a>
          </p>
        </PanelHeader>

        <PanelBody>
          <p className="max-w-3xl leading-7 break-words whitespace-pre-wrap">{reason}</p>
          {disputed ? (
            <p className="mt-4 flex items-start gap-2 text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {tMod("disputedPoemAlert")}
            </p>
          ) : null}
        </PanelBody>

        <PanelFooter>
          <div className="flex flex-wrap gap-2">
            {disputed ? (
              <>
                <form action={republishAction}>
                  <input type="hidden" name="report_id" value={id} />
                  <Button type="submit" disabled={republishPending} variant="secondary">
                    {republishPending ? <LoadingSpinner /> : null}
                    {republishPending
                      ? tMod("republishingEllipsis")
                      : formerStatus
                        ? tMod("republishAs", { status: formerStatus })
                        : tMod("republish")}
                  </Button>
                </form>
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
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
          {error ? (
            <Alert className="mt-3" variant="destructive">
              <AlertDescription><ActionError error={error} /></AlertDescription>
            </Alert>
          ) : null}
        </PanelFooter>
      </Panel>
    </li>
  );
}
