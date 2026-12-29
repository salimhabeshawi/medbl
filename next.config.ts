import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const supabaseOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
      : "";
  } catch {
    return "";
  }
})();

const turnstileOrigin = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? "https://challenges.cloudflare.com"
  : "";

const sentryOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_SENTRY_DSN
      ? new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin
      : "";
  } catch {
    return "";
  }
})();

const connectSrc = [
  "'self'",
  supabaseOrigin,
  supabaseOrigin ? supabaseOrigin.replace(/^https:/, "wss:") : "",
  turnstileOrigin,
  sentryOrigin,
]
  .filter(Boolean)
  .join(" ");

const isDev = process.env.NODE_ENV === "development";

const scriptSrc = [
  "'self'",
  "'unsafe-inline'",
  isDev ? "'unsafe-eval'" : "",
  turnstileOrigin,
]
  .filter(Boolean)
  .join(" ");

const frameSrc = ["'self'", turnstileOrigin].filter(Boolean).join(" ");

const cspHeader = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
  "font-src 'self' data:",
  `connect-src ${connectSrc}`,
  `frame-src ${frameSrc}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Content-Security-Policy",
    value: cspHeader,
  },
];

// Pages named `page.dev.tsx` exist only in development and in E2E builds.
const devPages = isDev || process.env.MEDBL_E2E_BUILD === "1";

const nextConfig: NextConfig = {
  // Names the offline copy kept by public/sw.js, so it is renewed per build.
  env: {
    NEXT_PUBLIC_APP_VERSION:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? String(Date.now()),
  },
  pageExtensions: [...(devPages ? ["dev.tsx"] : []), "tsx", "ts", "jsx", "js"],
  poweredByHeader: false,
  // Titles and descriptions are always in <head>, for every crawler and link
  // preview, instead of only for the ones Next.js knows by name.
  htmlLimitedBots: /.*/,
  // Read from disk while drawing share images.
  outputFileTracingIncludes: {
    "/og/**": ["./app/fonts/*.ttf", "./public/brand/medbl-mark-color-512.png"],
  },
  async redirects() {
    // The categories are a section of the home page, not a page of their own.
    return [{ source: "/categories", destination: "/home#categories", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/(moderate|profile|favorites|my-submissions|submit|auth|saved|offline|login|signup|forgot-password|reset-password|api)(.*)",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
