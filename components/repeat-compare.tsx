"use client";

import { useState, useTransition } from "react";
import { Columns2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "cn";
import { compareTexts } from "@/app/[locale]/moderate/(staff)/actions";
import { useErrorText } from "@/components/action-error";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ActionError } from "@/lib/action-errors";
import type { ComparedLine } from "@/lib/repeats";

/** Shows two texts next to each other, with the lines they share marked. */
export function RepeatCompare({
  text,
  other,
  newLabel,
  oldLabel,
}: {
  text: { body: string } | { poemId: string };
  other: { source: "poem" | "submission" | "removed"; id: string };
  newLabel: string;
  oldLabel: string;
}) {
  const t = useTranslations("Repeats");
  const errorText = useErrorText();
  const [lines, setLines] = useState<ComparedLine[] | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    startTransition(async () => {
      const result = await compareTexts({ text, ...other }).catch((): { error: ActionError } => ({
        error: "connection",
      }));
      if ("error" in result) toast.error(errorText(result.error));
      else setLines(result.lines);
    });
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={pending} onClick={open}>
        {pending ? <LoadingSpinner /> : <Columns2 aria-hidden="true" />}
        {t("compare")}
      </Button>
      <Dialog open={lines !== null} onOpenChange={(next) => !next && setLines(null)}>
        <DialogContent className="max-h-[85dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t("compareTitle")}</DialogTitle>
            <DialogDescription>{t("compareDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 sm:grid-cols-2">
            <Side label={newLabel} lines={(lines ?? []).filter(({ side }) => side === "new")} />
            <Side label={oldLabel} lines={(lines ?? []).filter(({ side }) => side === "old")} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Side({ label, lines }: { label: string; lines: ComparedLine[] }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold break-words">{label}</h3>
      <div className="rounded-lg border border-border p-3 text-sm leading-7">
        {lines.map((line) => (
          <p
            key={line.line_number}
            className={cn("min-h-7 rounded px-1.5 break-words", line.shared && "bg-primary/15")}
          >
            {line.shared ? <mark className="bg-transparent text-inherit">{line.line}</mark> : line.line}
          </p>
        ))}
      </div>
    </section>
  );
}
