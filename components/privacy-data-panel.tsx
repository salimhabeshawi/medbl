"use client";

import { useFormAction } from "@/components/use-form-action";
import { ActionError, useErrorText } from "@/components/action-error";
import { useState, useTransition } from "react";
import { Download, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { deleteMyAccount, exportMyData } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingSpinner } from "@/components/loading-spinner";

export function PrivacyDataPanel() {
  const t = useTranslations("PrivacyData");
  const errorText = useErrorText();
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, startExport] = useTransition();
  const [deleteState, deleteAction, isDeleting] = useFormAction(deleteMyAccount);

  function handleExport() {
    setExportError(null);
    startExport(async () => {
      const result = await exportMyData().catch(() => ({ ok: false, data: null, error: "connection" as const }));
      if (!result.ok || !result.data) {
        setExportError(result.error ? errorText(result.error) : t("exportError"));
        return;
      }
      const blob = new Blob([JSON.stringify(result.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `medbl-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-border bg-card shadow-none">
        <CardContent className="flex flex-col gap-4 p-6">
          <p className="text-sm text-muted-foreground">{t("intro")}</p>
          {exportError ? (
            <Alert variant="destructive">
              <AlertDescription>{exportError}</AlertDescription>
            </Alert>
          ) : null}
          <div>
            <Button
              type="button"
              variant="outline"
              disabled={isExporting}
              onClick={handleExport}
              className="gap-2"
            >
              {isExporting ? <LoadingSpinner /> : <Download className="size-4" />}
              {t("exportBtn")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/30 bg-card shadow-none">
        <CardContent className="p-6">
          <h3 className="text-base font-semibold text-destructive">
            {t("deleteHeading")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("deleteDesc")}</p>
          <form action={deleteAction} className="mt-4 flex flex-col gap-3 max-w-sm">
            {deleteState.error ? (
              <Alert variant="destructive">
                <AlertDescription><ActionError error={deleteState.error} /></AlertDescription>
              </Alert>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="delete-confirm">{t("deleteConfirmLabel")}</Label>
              <Input
                id="delete-confirm"
                name="confirm"
                required
                autoComplete="off"
                placeholder="DELETE"
              />
            </div>
            <Button
              type="submit"
              variant="destructive"
              disabled={isDeleting}
              className="w-fit gap-2"
            >
              {isDeleting ? <LoadingSpinner /> : <Trash2 className="size-4" />}
              {t("deleteBtn")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
