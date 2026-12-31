"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { usePublicPathname } from "@/components/use-public-pathname";
import { LAUNCH_BAR, LAUNCH_BAR_CLOSED_CLASS, LAUNCH_BAR_KEY } from "@/lib/launch-bar";

// Where someone is already joining, submitting, or moderating, and the two pages that
// are stored for reading offline.
const WITHOUT_BAR = [
  "/login", "/signup", "/forgot-password", "/reset-password", "/submit", "/moderate",
  "/saved", "/offline",
];

/** Invites the first poets. Closing it lasts, on this device only. */
export function LaunchBar() {
  const t = useTranslations("LaunchBar");
  const pathname = usePublicPathname();
  if (!LAUNCH_BAR) return null;
  if (WITHOUT_BAR.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;

  function close() {
    document.documentElement.classList.add(LAUNCH_BAR_CLOSED_CLASS);
    try {
      localStorage.setItem(LAUNCH_BAR_KEY, "closed");
    } catch {
      // Without storage it stays closed until the page is loaded again.
    }
  }

  return (
    <aside className="launch-bar" aria-label={t("label")} data-nosnippet="">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 py-1 pr-1 pl-4 sm:px-6 md:pl-16">
        <p className="min-w-0 flex-1 py-1 text-[13px] leading-5 sm:text-center sm:text-sm">
          {t("text")}{" "}
          <Link
            href="/submit"
            prefetch={false}
            className="font-semibold whitespace-nowrap underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            {t("link")}
          </Link>
        </p>
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className="launch-bar-close inline-flex size-11 shrink-0 items-center justify-center rounded-md opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current md:size-8"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
