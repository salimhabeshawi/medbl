"use client";

import { keepValues, useFormAction } from "@/components/use-form-action";
import { ActionError } from "@/components/action-error";
import { BackLink } from "@/components/back-link";
import { AuthCard } from "@/components/page-shell";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { requestPasswordReset, completePasswordReset } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/loading-spinner";
import { NewPasswordFields } from "@/components/password-field";
import { TurnstileWidget } from "@/components/turnstile-widget";

/** The whole card, because its heading changes once the link is on its way. */
export function ForgotPasswordCard({ notice }: { notice?: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <ForgotPasswordAttempt
      key={attempt}
      notice={attempt === 0 ? notice : null}
      onAgain={() => setAttempt(attempt + 1)}
    />
  );
}

function ForgotPasswordAttempt({ notice, onAgain }: { notice?: ReactNode; onAgain: () => void }) {
  const t = useTranslations("Recovery");
  const tAuth = useTranslations("Auth");
  const [state, action, pending] = useFormAction(requestPasswordReset);
  const [captchaToken, setCaptchaToken] = useState("");
  const back = <BackLink fallbackHref="/login">{t("backToLogin")}</BackLink>;

  if (state.success) {
    return (
      <AuthCard back={back} title={t("sentTitle")} intro={<span role="status">{t("forgotSuccess")}</span>}>
        <p className="mb-6 text-sm leading-6 text-muted-foreground">{t("sentHint")}</p>
        <Button type="button" variant="outline" className="w-full" onClick={onAgain}>
          {t("sentAgain")}
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard back={back} title={t("forgotTitle")} intro={t("forgotSubtitle")}>
      {notice}
      <form ref={keepValues} action={action} className="form-stack">
        <input type="hidden" name="captcha_token" value={captchaToken} />
        {state.error ? (
          <Alert variant="destructive">
            <AlertDescription><ActionError error={state.error} /></AlertDescription>
          </Alert>
        ) : null}
        <label className="flex flex-col gap-1 text-sm font-medium">
          {tAuth("emailLabel")}
          <Input type="email" name="email" required autoComplete="email" />
        </label>
        <TurnstileWidget onToken={setCaptchaToken} renewOn={state} />
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? <LoadingSpinner /> : null}
          {t("forgotBtn")}
        </Button>
      </form>
    </AuthCard>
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
