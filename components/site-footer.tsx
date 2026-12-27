"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { LocalizedCategory } from "@/components/i18n/localized";
import { categoryPath } from "@/lib/seo/urls";

const SOCIAL_LINKS = [
  {
    name: "Telegram",
    href: "https://t.me/medbl_et",
    Icon: (props: React.SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M21.944 4.306a1.15 1.15 0 0 0-1.22-.182L2.764 11.44c-.798.325-.788 1.46.017 1.77l4.383 1.69 1.662 5.207c.212.665 1.045.88 1.564.403l2.444-2.244 4.656 3.437c.594.439 1.44.113 1.592-.612l2.99-15.61a1.15 1.15 0 0 0-.128-1.175ZM9.62 14.37l8.214-5.134c.19-.118.382.14.222.297l-6.64 6.512a.95.95 0 0 0-.273.532l-.267 2.094c-.035.274-.425.302-.5.036l-1.084-3.79a.68.68 0 0 1 .328-.547Z" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    href: "#",
    Icon: (props: React.SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.1Z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    href: "#",
    Icon: (props: React.SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "#",
    Icon: (props: React.SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M21.582 6.186a2.506 2.506 0 0 0-1.768-1.768C18.254 4 12 4 12 4s-6.254 0-7.814.418A2.506 2.506 0 0 0 2.418 6.186C2 7.746 2 12 2 12s0 4.254.418 5.814a2.506 2.506 0 0 0 1.768 1.768C5.746 20 12 20 12 20s6.254 0 7.814-.418a2.506 2.506 0 0 0 1.768-1.768C22 16.254 22 12 22 12s0-4.254-.418-5.814ZM10 15.464V8.536L16 12l-6 3.464Z" />
      </svg>
    ),
  },
];

type FooterCategory = { slug: string; name_am: string | null; name_en: string | null };

/** Discovery pages, so that everything public is a few plain links away. */
const HUB_LINKS = [
  { href: "/poems", key: "newest" },
  { href: "/browse/most-viewed", key: "mostViewed" },
  { href: "/browse/most-loved", key: "mostLoved" },
  { href: "/poets", key: "poets" },
  { href: "/browse", key: "index" },
] as const;

export function SiteFooter({ categories }: { categories: FooterCategory[] }) {
  const tHubs = useTranslations("Hubs");
  const t = useTranslations("Landing");
  const tFooter = useTranslations("Footer");
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer w-full">
      <div className="site-footer-compact mx-auto w-full max-w-7xl items-center justify-center gap-2 border-t border-border/40 px-4 py-3 text-[11px] leading-none whitespace-nowrap text-muted-foreground/55">
        <Logo variant="lockup-horizontal" className="h-3.5 shrink-0" />
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">© {year}</span>
        <span aria-hidden="true">·</span>
        <span className="truncate">{tFooter("copyright")}</span>
      </div>

      <div className="site-footer-full mx-auto w-full max-w-7xl px-4 pb-10 pt-8 sm:px-8 sm:pb-12 sm:pt-10 lg:px-12">
        <div className="flex flex-col gap-10 border-t border-border pt-8 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Link href="/" aria-label="Medbl" className="w-fit">
                <Logo
                  variant="lockup-horizontal"
                  className="h-8 text-foreground"
                />
              </Link>
              <p className="font-serif text-sm italic text-muted-foreground">
                {tFooter("tagline")}
              </p>
            </div>

            <div
              className="flex items-center gap-2.5"
              aria-label="Social links"
            >
              {SOCIAL_LINKS.map(({ name, href, Icon }) => {
                const isExternal = href.startsWith("http");
                return (
                  <a
                    key={name}
                    href={href}
                    aria-label={name}
                    {...(isExternal
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          <nav
            className="grid grid-cols-2 gap-x-8 gap-y-6 text-sm text-muted-foreground sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-10"
            aria-label="Footer navigation"
          >
            <ul className="flex flex-col gap-2.5">
              {HUB_LINKS.map(({ href, key }) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-primary">
                    {tHubs(key)}
                  </Link>
                </li>
              ))}
            </ul>

            <ul className="flex flex-col gap-2.5">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={categoryPath(category.slug)}
                    className="transition-colors hover:text-primary"
                  >
                    <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/categories" className="transition-colors hover:text-primary">
                  {tHubs("allCategories")}
                </Link>
              </li>
            </ul>

            <ul className="flex flex-col gap-2.5">
              <li>
                <Link href="/#about" className="transition-colors hover:text-primary">
                  {t("navAbout")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="transition-colors hover:text-primary"
                >
                  {t("navHowItWorks")}
                </Link>
              </li>
              <li>
                <Link href="/#trust" className="transition-colors hover:text-primary">
                  {t("navTrust")}
                </Link>
              </li>
            </ul>

            <ul className="flex flex-col gap-2.5">
              <li>
                <Link
                  href="/#community"
                  className="transition-colors hover:text-primary"
                >
                  {t("navCommunity")}
                </Link>
              </li>
              <li>
                <Link
                  href="/home"
                  className="transition-colors hover:text-primary"
                >
                  {t("exploreArchive")}
                </Link>
              </li>
            </ul>

            <ul className="flex flex-col gap-2.5">
              <li>
                <Link
                  href="/terms"
                  className="transition-colors hover:text-primary"
                >
                  {tFooter("terms")}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="transition-colors hover:text-primary"
                >
                  {tFooter("privacy")}
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
