"use client";

import { useTranslations } from "next-intl";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { PublishedRepeat } from "@/lib/repeats";
import { poemPath } from "@/lib/seo/urls";

/**
 * Before a poem is sent: it looks like one that is already on Medbl. The submitter can
 * look at it, go back, or send anyway. "Send anyway" submits the form around this.
 */
export function RepeatNotice({
  repeats,
  pending,
  onBack,
}: {
  repeats: PublishedRepeat[];
  pending: boolean;
  onBack: () => void;
}) {
  const t = useTranslations("Repeats");
  return (
    <Alert className="border-primary/40 bg-accent/40">
      <AlertTitle>{t("noticeTitle")}</AlertTitle>
      <AlertDescription className="space-y-3 text-foreground">
        <ul className="space-y-1.5">
          {repeats.map((poem) => (
            <li key={poem.poem_number} className="break-words">
              {t(`kind_${poem.kind}`, { percent: poem.percent })}{" "}
              <a
                href={poemPath({ number: poem.poem_number, slug: poem.slug })}
                target="_blank"
                rel="noopener"
                className="font-semibold text-primary underline underline-offset-4"
              >
                #{poem.poem_number} {poem.title}
              </a>{" "}
              · {poem.poet_name_am}
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground">{t("noticeDesc")}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" autoFocus disabled={pending} onClick={onBack}>
            {t("goBack")}
          </Button>
          <Button type="submit" name="send_anyway" value="1" variant="outline" disabled={pending}>
            {pending ? <LoadingSpinner /> : null}
            {t("sendAnyway")}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
