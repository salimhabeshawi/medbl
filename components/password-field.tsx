"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { PasswordInput } from "@/components/password-input";
import { PasswordRule, PasswordStrength } from "@/components/password-strength";
import { Label } from "@/components/ui/label";
import { isPasswordAccepted } from "@/lib/password";

/**
 * A new password. Its strength and the rules appear once it is used, and the form is not
 * sent until every rule is met. Not for signing in: there a password only has to be right.
 */
export function PasswordField({
  label,
  onValue,
}: {
  label: React.ReactNode;
  onValue?: (password: string) => void;
}) {
  const id = useId();
  const tErrors = useTranslations("ActionErrors");
  const [password, setPassword] = useState("");
  // Stays open afterwards: closing it would move the button away under a click.
  const [used, setUsed] = useState(false);

  // React empties the form after an answer, without an input event.
  const followReset = useCallback((input: HTMLInputElement | null) => {
    const form = input?.form;
    if (!input || !form) return;
    const clear = () => {
      input.setCustomValidity("");
      setPassword("");
      setUsed(false);
    };
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, []);

  function read(input: HTMLInputElement) {
    setUsed(true);
    setPassword(input.value);
    onValue?.(input.value);
    input.setCustomValidity(
      input.value && !isPasswordAccepted(input.value) ? tErrors("weakPassword") : "",
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <Label htmlFor={id} className="leading-5">{label}</Label>
        <PasswordInput
          ref={followReset}
          id={id}
          name="password"
          required
          autoComplete="new-password"
          aria-describedby={used ? `${id}-rules` : undefined}
          onFocus={(event) => read(event.currentTarget)}
          onChange={(event) => read(event.currentTarget)}
        />
      </div>
      {used ? <PasswordStrength password={password} id={`${id}-rules`} /> : null}
    </div>
  );
}

/**
 * A new password, typed twice. The line under the second one says whether they match, and
 * the form is not sent before they do. Use in a form with `ref={keepValues}`.
 */
export function NewPasswordFields() {
  const id = useId();
  const t = useTranslations("Password");
  const tProfile = useTranslations("Profile");
  const tRecovery = useTranslations("Recovery");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const second = useRef<HTMLInputElement>(null);
  const matches = again !== "" && again === password;
  const mismatch = again !== "" && !matches ? tRecovery("passwordMismatch") : "";

  // Also when the first one changes after the second was typed.
  useEffect(() => second.current?.setCustomValidity(mismatch), [mismatch]);

  return (
    <>
      <PasswordField label={tProfile("newPasswordLabel")} onValue={setPassword} />
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor={id} className="leading-5">{tRecovery("confirmPasswordLabel")}</Label>
          <PasswordInput
            ref={second}
            id={id}
            name="confirm_password"
            required
            autoComplete="new-password"
            aria-describedby={`${id}-match`}
            onChange={(event) => setAgain(event.currentTarget.value)}
          />
        </div>
        <p id={`${id}-match`} aria-live="polite" className="text-xs">
          {again ? (
            <PasswordRule
              as="span"
              met={matches}
              // Halfway through typing nothing is wrong yet.
              wrong={!matches && !password.startsWith(again)}
            >
              {t(matches ? "match" : "noMatch")}
            </PasswordRule>
          ) : null}
        </p>
      </div>
    </>
  );
}
