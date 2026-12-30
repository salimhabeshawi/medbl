"use client";

import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  const t = useTranslations("NotFound");

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-16 sm:py-24">
      <Card className="w-full max-w-lg border border-border bg-card py-0 shadow-none ring-0">
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <FileQuestion className="size-8 text-primary" aria-hidden="true" />
          <p className="mt-4 text-sm font-semibold text-muted-foreground tabular-nums">404</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="outline">
              <Link href="/home">{t("backHome")}</Link>
            </Button>
            <Button asChild>
              <Link href="/poems">{t("browsePoems")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
