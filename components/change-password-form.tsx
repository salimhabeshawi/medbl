"use client";

import { keepValues, useFormAction } from "@/components/use-form-action";
import { ActionError } from "@/components/action-error";
import { useId, useState } from "react";
import { changePassword } from "@/app/actions";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Label } from "./ui/label";
import { LoadingSpinner } from "@/components/loading-spinner";
import { NewPasswordFields } from "@/components/password-field";
import { PasswordInput } from "@/components/password-input";
import { useTranslations } from "next-intl";

export function ChangePasswordForm() {
  const id = useId();
  const tProf = useTranslations("Profile");
  const tCommon = useTranslations("Common");

  const [state, formAction, pending] = useFormAction(changePassword);

  // A refusal keeps what was typed. A change empties the fields, by drawing them anew.
  const [seen, setSeen] = useState(state);
  const [changes, setChanges] = useState(0);
  if (state !== seen) {
    setSeen(state);
    if (state.success) setChanges(changes + 1);
  }

  return (
    <form ref={keepValues} action={formAction} className="form-stack">
      <Card className="gap-0 border border-border bg-card py-0 shadow-none ring-0">
        <CardHeader className="border-b border-border bg-accent/20 px-5 py-4 sm:px-6">
          <CardTitle className="font-serif text-lg font-semibold">
            {tProf("changePasswordTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-5 py-5 sm:px-6">
          {state.success ? (
            <Alert className="border-secondary/30 bg-secondary/10 text-secondary">
              <AlertDescription className="text-secondary/90">
                {tProf("passwordChanged")}
              </AlertDescription>
            </Alert>
          ) : null}
          {state.error ? (
            <Alert variant="destructive">
              <AlertTitle>{tCommon("error")}</AlertTitle>
              <AlertDescription><ActionError error={state.error} /></AlertDescription>
            </Alert>
          ) : null}

          <div key={changes} className="space-y-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor={id} className="leading-5">{tProf("currentPasswordLabel")}</Label>
              <PasswordInput
                id={id}
                name="current_password"
                required
                autoComplete="current-password"
              />
            </div>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <NewPasswordFields />
            </div>
          </div>
          <Button type="submit" disabled={pending} variant="outline">
            {pending ? <LoadingSpinner /> : null}
            {pending ? tCommon("loading") : tProf("changePasswordBtn")}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
