"use client";

import { keepValues, useFormAction } from "@/components/use-form-action";
import { ActionError } from "@/components/action-error";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { requestPasswordReset, completePasswordReset } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/loading-spinner";
import { NewPasswordFields } from "@/components/password-field";
import { TurnstileWidget } from "@/components/turnstile-widget";

export function ForgotPasswordForm() {
  const t = useTranslations("Recovery");
  const tAuth = useTranslations("Auth");
  const [state, action, pending] = useFormAction(requestPasswordReset);
  const [captchaToken, setCaptchaToken] = useState("");

  if (state.success) {
    return (
      <div className="space-y-4">
        <Alert>
          <AlertDescription>{t("forgotSuccess")}</AlertDescription>
        </Alert>
        <p className="text-center text-sm">
          <Link href="/login" className="font-medium underline hover:text-primary">
            {t("backToLogin")}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="captcha_token" value={captchaToken} />
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription><ActionError error={state.error} /></AlertDescription>
        </Alert>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="forgot-email">{tAuth("emailLabel")}</Label>
        <Input
          id="forgot-email"
          type="email"
          name="email"
          required
          autoComplete="email"
        />
      </div>
      <TurnstileWidget onToken={setCaptchaToken} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <LoadingSpinner /> : null}
        {t("forgotBtn")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-medium underline hover:text-primary">
          {t("backToLogin")}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const t = useTranslations("Recovery");
  const [state, action, pending] = useFormAction(completePasswordReset);

  return (
    <form ref={keepValues} action={action} className="form-stack">
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription><ActionError error={state.error} /></AlertDescription>
        </Alert>
      ) : null}
      <NewPasswordFields />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <LoadingSpinner /> : null}
        {t("resetBtn")}
      </Button>
    </form>
  );
}
