"use client";

import { useEffect, useRef } from "react";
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
}: {
  onToken?: (token: string) => void;
}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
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
        callback: (token) => onToken?.(token),
        "expired-callback": () => onToken?.(""),
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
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
      }
    };
  }, [siteKey, theme, onToken]);

  if (!siteKey) return null;

  return <div ref={containerRef} className="my-2 flex justify-center" />;
}
