"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { LocalizedCategory } from "@/components/i18n/localized";
import { categoryPath } from "@/lib/seo/urls";

// Only accounts that exist. Add the same address to lib/seo/social.ts.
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
              className="-ml-2.5 flex items-center gap-1"
              aria-label="Social links"
            >
              {SOCIAL_LINKS.map(({ name, href, Icon }) => (
                  <a
                    key={name}
                    href={href}
                    aria-label={name}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
              ))}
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
                <Link href="/home#categories" className="transition-colors hover:text-primary">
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
