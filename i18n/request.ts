import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locale";

export default getRequestConfig(async ({ requestLocale }) => {
  // Pages set it from their language segment. Server actions and route handlers
  // have no segment and read the cookie.
  const fromPage = await requestLocale;
  const chosen = isLocale(fromPage)
    ? fromPage
    : (await cookies()).get("NEXT_LOCALE")?.value;
  const locale = isLocale(chosen) ? chosen : DEFAULT_LOCALE;

  return {
    locale,
    // Global default so date/time formatting is identical on server and
    // client (avoids next-intl's ENVIRONMENT_FALLBACK hydration warning).
    timeZone: "Africa/Addis_Ababa",
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
