"use client";

import { Check, Dot, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { PASSWORD_MIN, PASSWORD_RULES, passwordStrength } from "@/lib/password";

const LOOK = {
  weak: { bar: "w-1/4 bg-destructive", step: 1 },
  fair: { bar: "w-1/2 bg-primary", step: 2 },
  good: { bar: "w-3/4 bg-secondary", step: 3 },
  strong: { bar: "w-full bg-secondary", step: 4 },
} as const;

/** One line that gets its tick when it is met. */
export function PasswordRule({
  as: Tag,
  met,
  wrong = false,
  children,
}: {
  as: "li" | "span";
  met: boolean;
  wrong?: boolean;
  children: React.ReactNode;
}) {
  const Icon = met ? Check : wrong ? X : Dot;
  return (
    <Tag
      data-met={met}
      className={cn(
        "flex items-center gap-1.5 text-muted-foreground transition-colors",
        met && "text-secondary",
        wrong && "text-destructive",
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </Tag>
  );
}

/** How strong a password is, and which rules it already meets. */
export function PasswordStrength({ password, id }: { password: string; id?: string }) {
  const t = useTranslations("Password");
  const strength = password ? passwordStrength(password) : null;
  return (
    <div className="space-y-2 text-xs font-normal text-muted-foreground">
      <div className="flex items-center gap-3">
        <div
          role="meter"
          aria-label={t("strength")}
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={strength ? LOOK[strength].step : 0}
          aria-valuetext={strength ? t(strength) : t("empty")}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-border/60"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300 motion-reduce:transition-none",
              strength ? LOOK[strength].bar : "w-0",
            )}
          />
        </div>
        <span aria-live="polite" className="min-w-12 text-end font-medium">
          {strength ? t(strength) : null}
        </span>
      </div>
      <ul id={id} className="space-y-1">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.met(password);
          return (
            <PasswordRule key={rule.id} as="li" met={met}>
              {t(`rule_${rule.id}`, { count: PASSWORD_MIN })}
              {met ? <span className="sr-only">{t("met")}</span> : null}
            </PasswordRule>
          );
        })}
      </ul>
    </div>
  );
}
