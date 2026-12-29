"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { completePoem, rejectAsRepeat } from "@/app/[locale]/moderate/(staff)/actions";
import { LocalizedDate } from "@/components/i18n/localized";
import { ModerationDialog } from "@/components/moderation-dialog";
import { RepeatCompare } from "@/components/repeat-compare";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { BANNED_REASON } from "@/lib/removal";
import { REPEAT_REASON, type RepeatMatch } from "@/lib/repeats";
import { poemPath } from "@/lib/seo/urls";

const NOT_A_COPY = "none";

/**
 * Texts that look like the submission on this card, and what can be done about it.
 * Lives inside the card's form: the choice below is sent along with "Approve".
 */
export function RepeatMatches({
  submissionId,
  matches,
  body,
  seen,
}: {
  submissionId: string;
  matches: RepeatMatch[];
  /** The text as the moderator has edited it. */
  body: string;
  /** The submission as this card was opened with. */
  seen: { title: string; body: string };
}) {
  const t = useTranslations("Repeats");
  const [copyOf, setCopyOf] = useState(NOT_A_COPY);
  if (matches.length === 0) return null;
  const published = matches.filter(({ source }) => source === "poem");
  const nameOf = (match: RepeatMatch) =>
    [match.poem_number ? `#${match.poem_number}` : null, match.title].filter(Boolean).join(" ");

  return (
    <fieldset className="min-w-0 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
      <legend className="px-1">
        <Badge variant="outline" className="gap-1 border-destructive/40 bg-card text-destructive">
          <AlertTriangle className="size-3" aria-hidden="true" />
          {t("looksLikeRepeat")}
        </Badge>
      </legend>
      <ul className="flex flex-col gap-3">
        {matches.map((match) => (
          <li
            key={`${match.source}-${match.id}`}
            className="space-y-2 rounded-lg border border-border/70 bg-card p-3 text-sm"
          >
            <p className="break-words">
              <span className="font-medium">
                {t(`kind_${match.kind}`, { percent: match.percent })}
              </span>{" "}
              {match.source === "poem" && match.slug && match.poem_number ? (
                <a
                  href={poemPath({ number: match.poem_number, slug: match.slug })}
                  target="_blank"
                  rel="noopener"
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  {nameOf(match)}
                </a>
              ) : (
                <strong className="font-semibold">{nameOf(match)}</strong>
              )}
              {match.poet_name_am ? <span className="text-muted-foreground"> · {match.poet_name_am}</span> : null}
            </p>
            {match.source === "poem" ? null : (
              <p className={match.source === "removed" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                {t(match.source === "removed" ? "wasRemoved" : match.reason ? "wasRejected" : "alsoWaiting")}{" "}
                <LocalizedDate iso={match.happened_at} variant="numeric" />
                {match.reason ? (
                  <>
                    {": "}
                    {match.reason === REPEAT_REASON
                      ? t("reasonRepeat")
                      : match.reason === BANNED_REASON
                        ? t("reasonBanned")
                        : match.reason}
                  </>
                ) : null}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <RepeatCompare
                text={{ body }}
                other={{ source: match.source, id: match.id }}
                newLabel={t("thisSubmission")}
                oldLabel={nameOf(match)}
              />
              {match.source === "poem" ? (
                <ModerationDialog
                  trigger={
                    <Button type="button" variant="outline" size="sm">
                      {t("reject")}
                    </Button>
                  }
                  title={t("rejectTitle")}
                  description={t("rejectDesc", { poem: nameOf(match) })}
                  confirmLabel={t("reject")}
                  destructive
                  onConfirm={() =>
                    rejectAsRepeat({
                      submissionId,
                      poemId: match.id,
                      seenTitle: seen.title,
                      seenBody: seen.body,
                    })
                  }
                  done={() => t("rejected")}
                />
              ) : null}
              {match.source === "poem" && match.kind === "longer" && !match.disputed ? (
                <ModerationDialog
                  trigger={
                    <Button type="button" variant="outline" size="sm">
                      {t("complete", { number: match.poem_number ?? 0 })}
                    </Button>
                  }
                  title={t("completeTitle", { number: match.poem_number ?? 0 })}
                  description={t("completeDesc")}
                  confirmLabel={t("completeConfirm")}
                  onConfirm={() =>
                    completePoem({
                      submissionId,
                      poemId: match.id,
                      seenTitle: seen.title,
                      seenBody: seen.body,
                      body,
                    })
                  }
                  done={() => t("completed")}
                >
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-border p-3 text-sm leading-7 break-words whitespace-pre-wrap">
                    {body}
                  </div>
                </ModerationDialog>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {published.length > 0 ? (
        <>
          <input type="hidden" name="duplicate_of" value={copyOf === NOT_A_COPY ? "" : copyOf} />
          <input type="hidden" name="shown_repeats" value={published.map(({ id }) => id).join(",")} />
          <RadioGroup className="mt-4 gap-2" aria-label={t("ifApproved")} value={copyOf} onValueChange={setCopyOf}>
            <p className="text-sm font-medium">{t("ifApproved")}</p>
            {[{ id: NOT_A_COPY, label: t("asNew") }, ...published.map((match) => ({
              id: match.id,
              label: t("asCopy", { poem: nameOf(match) }),
            }))].map((choice) => (
              <label
                key={choice.id}
                htmlFor={`copy-${submissionId}-${choice.id}`}
                className="flex min-w-0 cursor-pointer items-start gap-3 text-sm"
              >
                <RadioGroupItem id={`copy-${submissionId}-${choice.id}`} value={choice.id} className="mt-0.5" />
                <span className="min-w-0 break-words">{choice.label}</span>
              </label>
            ))}
          </RadioGroup>
        </>
      ) : null}
    </fieldset>
  );
}
