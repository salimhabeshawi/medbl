"use client";

import { useFormAction } from "@/components/use-form-action";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { updatePoet } from "@/app/[locale]/moderate/(staff)/actions";
import { ActionError } from "@/components/action-error";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useSaved } from "@/components/poem-edit-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { currentEcYear, gcToEc } from "@/lib/calendar";
import type { StaffPoet } from "@/lib/removal";

/** A moderator's correction of a poet's public details. */
export function PoetEditForm({ poet, onSaved }: { poet: StaffPoet; onSaved: () => void }) {
  const tMod = useTranslations("Moderate");
  const tProfile = useTranslations("Profile");
  const tCommon = useTranslations("Common");
  const field = useId();
  const [state, action, pending] = useFormAction(updatePoet);
  const [nameAm, setNameAm] = useState(poet.name_am);
  const [nameEn, setNameEn] = useState(poet.name_en ?? "");
  const [year, setYear] = useState(poet.birth_year ? String(gcToEc(poet.birth_year)) : "");
  const [bio, setBio] = useState(poet.bio ?? "");
  useSaved(state, onSaved);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="poet_id" value={poet.id} />
      <div className="space-y-2">
        <Label htmlFor={`${field}-am`}>{tMod("nameAmharic")}</Label>
        <Input id={`${field}-am`} name="name_am" required value={nameAm} onChange={(e) => setNameAm(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-en`}>{tMod("nameEnglish")}</Label>
        <Input id={`${field}-en`} name="name_en" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-year`}>{tProfile("birthYearLabel")}</Label>
        <Input
          id={`${field}-year`}
          name="birth_year"
          type="number"
          inputMode="numeric"
          min={1000}
          max={currentEcYear()}
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-bio`}>{tMod("bio")}</Label>
        <Textarea id={`${field}-bio`} name="bio" rows={6} value={bio} onChange={(e) => setBio(e.target.value)} />
      </div>
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription><ActionError error={state.error} /></AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? <LoadingSpinner /> : null}
        {pending ? tCommon("saving") : tCommon("saveEdits")}
      </Button>
    </form>
  );
}
