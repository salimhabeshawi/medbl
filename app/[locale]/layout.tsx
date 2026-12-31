import type { Metadata, Viewport } from "next";
import { Lora, Inter } from "next/font/google";
import localFont from "next/font/local";
import "@/app/globals.css";
import { LaunchBar } from "@/components/launch-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { InstallAppPrompt } from "@/components/install-app-prompt";
import { LocaleProvider } from "@/components/locale-provider";
import { SessionProvider } from "@/components/session-provider";
import { LAUNCH_BAR_SCRIPT } from "@/lib/launch-bar";
import { SESSION_HINT_SCRIPT } from "@/lib/session-hint";
import { JsonLd } from "@/components/json-ld";
import { setRequestLocale } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locale";
import { listCategories } from "@/lib/public/data";
import { organizationLd, webSiteLd } from "@/lib/seo/json-ld";
import { SOCIAL_PROFILES } from "@/lib/seo/social";
import { absoluteUrl, siteOrigin } from "@/lib/seo/urls";

// Noto Sans Ethiopic, cut to the weights in use: see app/fonts/README.md. The
// letters of Amharic come first; the rest load only where they are used.
const notoSansEthiopic = localFont({
  src: "../fonts/NotoSansEthiopic-basic.woff2",
  weight: "400 700",
  variable: "--font-noto-ethiopic",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+1200-137F, U+1380-1399" }],
});
const notoSansEthiopicExtended = localFont({
  src: "../fonts/NotoSansEthiopic-extended.woff2",
  weight: "400 700",
  variable: "--font-noto-ethiopic-extended",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["Abyssinica SIL", "Nyala", "Noto Sans Ethiopic", "system-ui"],
  declarations: [{ prop: "unicode-range", value: "U+2D80-2DDF, U+AB00-AB2F, U+1E7E0-1E7FF" }],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Pages that search engines may list set their own title and description with
// publicMetadata(); these are the fallbacks for account pages.
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "Medbl — Amharic Poetry Collection",
    template: "%s | Medbl",
  },
  description: "መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection.",
  applicationName: "Medbl",
  openGraph: {
    siteName: "መድብል Medbl",
    locale: "am_ET",
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#B5651D",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  // proxy.ts fills this segment from the language cookie. Anything else is an
  // unknown address, and [...rest] answers it.
  const { locale: segment } = await params;
  const locale = isLocale(segment) ? segment : DEFAULT_LOCALE;
  setRequestLocale(locale);
  // The footer is never worth failing a page for.
  const categories = await listCategories().catch(() => []);
  const footerCategories = categories
    .filter((category) => category.poem_count > 0)
    .sort((a, b) => b.poem_count - a.poem_count)
    .slice(0, 6)
    .map(({ slug, name_am, name_en }) => ({ slug, name_am, name_en }));

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${notoSansEthiopic.variable} ${notoSansEthiopicExtended.variable} ${lora.variable} ${inter.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add('js');${SESSION_HINT_SCRIPT}${LAUNCH_BAR_SCRIPT}`,
          }}
        />
        <link
          rel="search"
          type="application/opensearchdescription+xml"
          title="መድብል Medbl"
          href={absoluteUrl("/opensearch.xml")}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <JsonLd data={organizationLd(siteOrigin(), SOCIAL_PROFILES)} />
        <JsonLd data={webSiteLd(siteOrigin())} />
        <LocaleProvider initialLocale={locale}>
          <SessionProvider>
          <ThemeProvider>
            <LaunchBar />
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter categories={footerCategories} />
            <Toaster />
            <InstallAppPrompt />
          </ThemeProvider>
          </SessionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
