"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import type { CategorySelectRecord } from "@/components/category-select";
import { PoemSubmissionForm } from "@/components/poem-submission-form";
import type { EditableSubmission } from "@/components/submission-actions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** Opens a rejected poem to read, correct, and send again as a new submission. */
export function ResendSubmission({
  submission,
  categories,
}: {
  submission: EditableSubmission;
  categories: CategorySelectRecord[];
}) {
  const t = useTranslations("MySubmissions");
  const [open, setOpen] = useState(false);
  const own = submission.isOwnPoem;
  return (
    <>
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setOpen(true)}>
        <RotateCcw aria-hidden="true" />
        {t("resend")}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader className="pr-10">
            <SheetTitle className="font-serif text-lg">{t("resend")}</SheetTitle>
            <SheetDescription>{t("resendDesc")}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <PoemSubmissionForm
              categories={categories}
              path={own ? "own" : "other"}
              resend
              lockedPoetId={own ? (submission.poet?.id ?? null) : null}
              lockedPoet={own ? (submission.poet ?? null) : null}
              initialValues={submission}
              onSaved={() => {
                setOpen(false);
                toast.success(t("resent"));
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
