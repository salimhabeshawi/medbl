"use client";

import { useId, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LIMITS } from "@/lib/limits";
import type { RemovalError, RemovalResult } from "@/lib/removal";

/**
 * Asks before a decision about a poem or a member: what will happen, why (when a
 * reason is needed), and at most one extra choice, which is off until chosen.
 */
export function ModerationDialog({
  trigger,
  title,
  description,
  confirmLabel,
  destructive = false,
  reasonLabel,
  option,
  children,
  onConfirm,
  done,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  /** Set when a reason is required. */
  reasonLabel?: string;
  option?: { label: string; hint: string };
  /** Shown above the buttons, for example the text that will be used. */
  children?: React.ReactNode;
  onConfirm: (input: { reason: string; option: boolean }) => Promise<RemovalResult>;
  done: (count: number) => string;
}) {
  const t = useTranslations("Removal");
  const field = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [chosen, setChosen] = useState(false);
  const [error, setError] = useState<RemovalError | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await onConfirm({ reason, option: chosen }).catch(
        (): RemovalResult => ({ ok: false, error: "failed" }),
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      toast.success(done(result.count));
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (next) {
          setReason("");
          setChosen(false);
          setError(null);
        }
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="grid-cols-[minmax(0,1fr)]">
        <AlertDialogHeader>
          <AlertDialogTitle className="max-w-full break-words">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {reasonLabel ? (
          <div className="space-y-2">
            <Label htmlFor={`${field}-reason`}>{reasonLabel}</Label>
            <Textarea
              id={`${field}-reason`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={LIMITS.moderationReasonMax}
              disabled={pending}
              required
              rows={3}
            />
          </div>
        ) : null}
        {option ? (
          <div className="flex items-start gap-3">
            <Switch
              id={`${field}-option`}
              checked={chosen}
              onCheckedChange={setChosen}
              disabled={pending}
              aria-describedby={`${field}-hint`}
              className="mt-0.5"
            />
            <div className="min-w-0 space-y-1">
              <Label htmlFor={`${field}-option`} className="leading-5">{option.label}</Label>
              <p id={`${field}-hint`} className="text-xs leading-5 text-muted-foreground">
                {option.hint}
              </p>
            </div>
          </div>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{t(`error_${error}`)}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={pending || (reasonLabel !== undefined && !reason.trim())}
            onClick={(event) => {
              // Stay open until the server answers, so a refusal can be read.
              event.preventDefault();
              confirm();
            }}
          >
            {pending ? <LoadingSpinner /> : null}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
