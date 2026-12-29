"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { useTranslations } from "next-intl";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "./ui/button";

const statuses = ["", "pending", "approved", "rejected"] as const;

export function SubmissionStatusFilters({
  value,
  counts,
  className,
}: {
  value: string;
  counts: Record<(typeof statuses)[number], number>;
  className?: string;
}) {
  const t = useTranslations("MySubmissions");
  const router = useRouter();
  const pathname = usePublicPathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useState(value);

  function selectStatus(status: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (status) params.set("status", status);
    else params.delete("status");
    params.delete("page");
    const query = params.toString();
    setChosen(status);
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
  }

  return (
    <div
      className={className ?? "mb-6 flex flex-wrap gap-2"}
      aria-label={t("statusFilters")}
    >
      {statuses.map((status) => (
        <Button
          key={status || "all"}
          type="button"
          size="sm"
          variant={value === status ? "default" : "outline"}
          onClick={() => selectStatus(status)}
          disabled={pending}
          aria-busy={(pending && chosen === status) || undefined}
        >
          {pending && chosen === status ? <LoadingSpinner /> : null}
          {status === "pending"
            ? t("pending")
            : status === "approved"
              ? t("approved")
              : status === "rejected"
                ? t("rejected")
                : t("all")}{" "}
          ({counts[status]})
        </Button>
      ))}
    </div>
  );
}
