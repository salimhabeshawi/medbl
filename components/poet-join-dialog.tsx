"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { countPoemsOfPoet, mergePoets } from "@/app/[locale]/moderate/(staff)/actions";
import { LoadingSpinner } from "@/components/loading-spinner";
import { PoetSelect } from "@/components/poet-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { RemovalError, RemovalResult, StaffPoet } from "@/lib/removal";
import type { PoetResult } from "@/lib/suggestions";

/** Finds the other record of the same poet, then asks which of the two to keep. */
export function PoetJoinDialog({ poet, trigger }: { poet: StaffPoet; trigger: React.ReactNode }) {
  const t = useTranslations("StaffPoets");
  const tPoets = useTranslations("Poets");
  const tRemoval = useTranslations("Removal");
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState<(PoetResult & { poems: number | null }) | null>(null);
  const [keep, setKeep] = useState(poet.id);
  const [error, setError] = useState<RemovalError | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(next: PoetResult | null) {
    setError(null);
    setKeep(poet.id);
    if (!next || next.id === poet.id) {
      setOther(null);
      if (next) setError("notJoinable");
      return;
    }
    setOther({ ...next, poems: null });
    void countPoemsOfPoet(next.id)
      .catch(() => null)
      .then((poems) => setOther((current) => (current?.id === next.id ? { ...current, poems } : current)));
  }

  function join() {
    if (!other) return;
    setError(null);
    startTransition(async () => {
      const duplicate = keep === poet.id ? other.id : poet.id;
      const result = await mergePoets(keep, duplicate).catch(
        (): RemovalResult => ({ ok: false, error: "failed" }),
      );
      if (!result.ok) return setError(result.error);
      setOpen(false);
      toast.success(t("joined"));
    });
  }

  const choices = other
    ? [
        { id: poet.id, name: poet.name_am, nameEn: poet.name_en, poems: Number(poet.poem_count) },
        { id: other.id, name: other.name_am, nameEn: other.name_en, poems: other.poems },
      ]
    : [];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (next) {
          setOther(null);
          setError(null);
          setKeep(poet.id);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="grid-cols-[minmax(0,1fr)] overflow-visible">
        <DialogHeader>
          <DialogTitle className="pr-8 break-words">{t("joinTitle", { name: poet.name_am })}</DialogTitle>
          <DialogDescription>{t("joinDesc")}</DialogDescription>
        </DialogHeader>
        {other ? (
          <RadioGroup value={keep} onValueChange={setKeep} aria-label={t("keepWhich")} className="grid-cols-[minmax(0,1fr)] gap-2">
            <p className="text-sm font-medium">{t("keepWhich")}</p>
            {choices.map((choice) => (
              <label
                key={choice.id}
                htmlFor={`keep-${choice.id}`}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 text-sm has-data-[state=checked]:border-primary/50 has-data-[state=checked]:bg-accent/40"
              >
                <RadioGroupItem id={`keep-${choice.id}`} value={choice.id} className="mt-0.5" />
                <span className="min-w-0">
                  <span className="block font-medium break-words">{choice.name}</span>
                  <span className="block text-xs break-words text-muted-foreground">
                    {choice.nameEn ? `${choice.nameEn} · ` : ""}
                    {choice.poems === null ? "…" : tPoets("poemCount", { count: choice.poems })}
                  </span>
                </span>
              </label>
            ))}
            <button
              type="button"
              onClick={() => choose(null)}
              className="justify-self-start text-xs text-primary underline underline-offset-4"
            >
              {t("chooseOther")}
            </button>
          </RadioGroup>
        ) : (
          <PoetSelect value={null} onChange={choose} />
        )}
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{tRemoval(`error_${error}`)}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button type="button" disabled={!other || pending} onClick={join}>
            {pending ? <LoadingSpinner /> : null}
            {t("join")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
