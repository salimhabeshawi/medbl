"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { NextIntlClientProvider } from "next-intl";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Messages = Record<string, any>;

type LocaleCtx = {
  locale: string;
  switchLocale: (next: string) => void;
};

const LocaleContext = createContext<LocaleCtx>({
  locale: "am",
  switchLocale: () => {},
});

export function useLocaleSwitch() {
  return useContext(LocaleContext);
}

export function LocaleProvider({
  initialLocale,
  messagesAm,
  messagesEn,
  children,
}: {
  initialLocale: string;
  messagesAm: Messages;
  messagesEn: Messages;
  children: React.ReactNode;
}) {
  const [locale, setLocale] = useState(initialLocale);

  const switchLocale = useCallback((next: string) => {
    const valid = next === "en" ? "en" : "am";
    // 1. Persist cookie so future SSR loads and reloads start in the right locale.
    document.cookie = `NEXT_LOCALE=${valid}; path=/; max-age=31536000; SameSite=Lax`;
    // 2. Keep <html lang> accurate immediately for fonts and assistive tech.
    document.documentElement.lang = valid;
    // 3. Swap messages synchronously in React state — zero network round-trip.
    setLocale(valid);
  }, []);

  const contextValue = useMemo(
    () => ({ locale, switchLocale }),
    [locale, switchLocale],
  );

  const messages = locale === "en" ? messagesEn : messagesAm;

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
