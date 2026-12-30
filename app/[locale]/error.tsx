"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Errors");

  useEffect(() => {
    // Log digest only in production — never expose stack traces or SQL details in UI.
    if (error.digest) {
      console.error("App error digest:", error.digest);
    }
  }, [error.digest]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-16 sm:py-24">
      <Card className="w-full max-w-lg border border-border bg-card py-0 shadow-none ring-0">
        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
          <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-semibold text-foreground">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button onClick={reset}>
              {t("retry")}
            </Button>
            <Button asChild variant="outline">
              <Link href="/home">{t("backHome")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
