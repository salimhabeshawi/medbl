"use client";

import { useTranslations } from "next-intl";
import { splitError, type ActionError as Code } from "@/lib/action-errors";

/** The sentence for an error code, in the reader's language. */
export function useErrorText() {
  const t = useTranslations("ActionErrors");
  return (error: Code): string => {
    const parts = splitError(error);
    return parts && t.has(parts.code as "failed")
      ? t(parts.code as "failed", { count: parts.count })
      : t("failed");
  };
}

export function ActionError({ error }: { error: Code }) {
  return <>{useErrorText()(error)}</>;
}

/**
 * A message whose code comes from the address, on the sign-in pages. Anything but a
 * known code shows nothing, so a link cannot put words on the page.
 */
export function AddressNotice({ code, tone }: { code?: string; tone: "error" | "info" }) {
  const t = useTranslations("ActionErrors");
  const parts = typeof code === "string" ? splitError(code) : null;
  if (!parts || !t.has(parts.code as "failed")) return null;
  return (
    <p
      role="status"
      className={
        tone === "error"
          ? "mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          : "mb-4 rounded-md border border-secondary/30 bg-secondary/10 px-3 py-2 text-sm text-secondary"
      }
    >
      {t(parts.code as "failed", { count: parts.count })}
    </p>
  );
}
