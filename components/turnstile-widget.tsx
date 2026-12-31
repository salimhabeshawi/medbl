"use client";

import { useEffect, useRef, useState } from "react";
import { useIsLoadingView } from "@/components/skeletonize";
import { useTheme } from "@/components/theme-provider";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          language?: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      remove?: (id: string) => void;
    };
  }
}

const SCRIPT_ID = "cf-turnstile-script";

/**
 * Zero-dependency Cloudflare Turnstile CAPTCHA widget.
 * Gracefully no-ops with a console warning when NEXT_PUBLIC_TURNSTILE_SITE_KEY
 * is unset (e.g., local development).
 */
export function TurnstileWidget({
  onToken,
  renewOn,
}: {
  onToken?: (token: string) => void;
  /** Each check counts once: a new value here asks for a new one. */
  renewOn?: unknown;
}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const { theme } = useTheme();
  const loadingView = useIsLoadingView();

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (loadingView) return;
    if (!siteKey) {
      if (process.env.NODE_ENV === "development") {
        console.warn(
          "Turnstile disabled: NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set.",
        );
      }
      return;
    }

    const renderWidget = () => {
      if (!containerRef.current || !window.turnstile || widgetIdRef.current) {
        return;
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: theme === "dark" ? "dark" : theme === "light" ? "light" : "auto",
        language: "auto",
        callback: (token) => onTokenRef.current?.(token),
        "expired-callback": () => onTokenRef.current?.(""),
        "error-callback": () => onTokenRef.current?.(""),
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);

      return () => {
        script?.removeEventListener("load", renderWidget);
        if (widgetIdRef.current && window.turnstile?.remove) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
          onTokenRef.current?.("");
        }
      };
    }

    return () => {
      if (widgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
        onTokenRef.current?.("");
      }
    };
  }, [siteKey, theme, loadingView, renewOn]);

  if (!siteKey) return null;

  // The check itself is 65px high and arrives late; its place is kept.
  return <div ref={containerRef} className="my-2 flex min-h-[65px] justify-center" />;
}

/**
 * Self-contained hidden input + Turnstile widget for forms that submit via
 * Server Actions (including Server Component pages such as /login).
 */
export function TurnstileField({ name = "captcha_token" }: { name?: string }) {
  const [token, setToken] = useState("");

  return (
    <>
      <input type="hidden" name={name} value={token} />
      <TurnstileWidget onToken={setToken} />
    </>
  );
}
