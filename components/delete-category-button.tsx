"use client";

import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useTranslations } from "next-intl";

/**
 * The delete button for one category row.
 *
 * It is a separate component purely so it can call `useFormStatus`, which
 * reports the state of the *enclosing* `<form action={deleteCategory}>`.
 * All rows share one `useActionState`, whose pending flag cannot tell which row
 * was clicked, so the flag is read from a descendant of that row's form.
 */
export function DeleteCategoryButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const tCommon = useTranslations("Common");

  return (
    <Button
      type="submit"
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-busy={pending || undefined}
      className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
      aria-label={`${tCommon("delete")} ${label}`}
    >
      {pending ? <LoadingSpinner /> : <Trash2 className="size-3.5" />}
    </Button>
  );
}
