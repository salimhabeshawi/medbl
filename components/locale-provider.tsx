"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { NextIntlClientProvider } from "next-intl";
// Part of the script bundle, which browsers keep between pages. As props they
// were repeated inside the HTML of every page.
import messagesAm from "@/messages/am.json";
import messagesEn from "@/messages/en.json";

export type AppLocale = "am" | "en";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Messages = Record<string, any>;

type LocaleCtx = {
  locale: AppLocale;
  messages: Messages;
  switchLocale: (next: string) => void;
};

const LocaleContext = createContext<LocaleCtx>({
  locale: "am",
  messages: {},
  switchLocale: () => {},
});

export function useLocaleSwitch() {
  return useContext(LocaleContext);
}

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: string;
  children: React.ReactNode;
}) {
  const startLocale: AppLocale = initialLocale === "en" ? "en" : "am";
  const [locale, setLocale] = useState<AppLocale>(startLocale);
  const localeRef = useRef<AppLocale>(startLocale);

  const switchLocale = useCallback((next: string) => {
    const valid: AppLocale = next === "en" ? "en" : "am";
    if (localeRef.current === valid) return;
    localeRef.current = valid;
    // 1. Update <html lang> immediately for fonts and assistive tech.
    document.documentElement.lang = valid;
    // 2. Swap locale & messages synchronously in React state — zero network round-trip.
    setLocale(valid);
    // 3. Persist cookie so future SSR loads and reloads start in the right locale.
    document.cookie = `NEXT_LOCALE=${valid}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);

  // The offline pages are stored without cookies, so they arrive in Amharic
  // whatever the reader chose.
  useEffect(() => {
    const chosen = /(?:^|; )NEXT_LOCALE=(am|en)(?:;|$)/.exec(document.cookie);
    if (chosen) switchLocale(chosen[1]);
  }, [switchLocale]);

  const messages: Messages = locale === "en" ? messagesEn : messagesAm;

  const contextValue = useMemo<LocaleCtx>(
    () => ({ locale, messages, switchLocale }),
    [locale, messages, switchLocale],
  );

  return (
    <LocaleContext.Provider value={contextValue}>
      <NextIntlClientProvider
        locale={locale}
        messages={messages}
        timeZone="Africa/Addis_Ababa"
      >
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}
