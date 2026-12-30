"use client";

import { useFormAction } from "@/components/use-form-action";
import { ActionError } from "@/components/action-error";
import { useState } from "react";
import { changeEmail } from "@/app/actions";
import { Alert, AlertDescription } from "./ui/alert";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useTranslations } from "next-intl";

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const tProf = useTranslations("Profile");
  const tCommon = useTranslations("Common");

  const [state, formAction, pending] = useFormAction(changeEmail);
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="form-stack">
      <Card className="gap-0 border border-border bg-card py-0 shadow-none ring-0">
        <CardHeader className="border-b border-border bg-accent/20 px-5 py-4 sm:px-6">
          <CardTitle className="font-serif text-lg font-semibold">
            {tProf("changeEmailTitle")}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {tProf("currentEmail", { email: currentEmail })}
          </p>
        </CardHeader>
        <CardContent className="space-y-4 px-5 py-5 sm:px-6">
          {state.error ? (
            <Alert variant="destructive">
              <AlertDescription><ActionError error={state.error} /></AlertDescription>
            </Alert>
          ) : null}
          {state.success ? (
            <Alert className="border-secondary/30 bg-secondary/10 text-secondary">
              <AlertDescription className="text-secondary/90">
                {tProf("emailLinksSent")}
              </AlertDescription>
            </Alert>
          ) : null}

          <label className="space-y-2 text-sm font-medium">
            <span>{tProf("newEmailLabel")}</span>
            <Input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2"
            />
          </label>
          <Button
            type="submit"
            disabled={pending}
            variant="outline"
            className="mt-4"
          >
            {pending ? <LoadingSpinner /> : null}
            {pending ? tCommon("loading") : tProf("changeEmailBtn")}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
