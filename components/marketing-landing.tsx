"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Feather,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/brand/logo";

export function MarketingLanding() {
  const locale = useLocale();
  const isAmharic = locale === "am";
  const t = useTranslations("Landing");
  const tFooter = useTranslations("Footer");

  const eyebrowClass = cn(
    "inline-flex items-center gap-3 text-xs font-semibold",
    isAmharic ? "tracking-[0.04em]" : "uppercase tracking-[0.18em]",
  );

  const navLinks = [
    { href: "#about", label: t("navAbout") },
    { href: "#how-it-works", label: t("navHowItWorks") },
    { href: "#trust", label: t("navTrust") },
    { href: "#community", label: t("navCommunity") },
  ];

  const pillars = [
    {
      numeral: "፩",
      title: t("pillarPoetsTitle"),
      description: t("pillarPoetsDesc"),
    },
    {
      numeral: "፪",
      title: t("pillarBilingualTitle"),
      description: t("pillarBilingualDesc"),
    },
    {
      numeral: "፫",
      title: t("pillarCuratedTitle"),
      description: t("pillarCuratedDesc"),
    },
  ];

  const steps = [
    {
      numeral: "፩",
      index: "01",
      title: t("readTitle"),
      description: t("readDescription"),
      Icon: BookOpen,
    },
    {
      numeral: "፪",
      index: "02",
      title: t("contributeTitle"),
      description: t("contributeDescription"),
      Icon: Feather,
    },
    {
      numeral: "፫",
      index: "03",
      title: t("reviewTitle"),
      description: t("reviewDescription"),
      Icon: ShieldCheck,
    },
  ];

  const attributionTiers = [
    {
      key: "verified",
      label: t("verifiedLabel"),
      description: t("verifiedDesc"),
      variant: "default" as const,
      Icon: BadgeCheck,
      iconClass: "text-primary bg-primary/10",
    },
    {
      key: "community",
      label: t("communityLabel"),
      description: t("communityDesc"),
      variant: "secondary" as const,
      Icon: Users,
      iconClass: "text-secondary bg-secondary/10",
    },
    {
      key: "disputed",
      label: t("disputedLabel"),
      description: t("disputedDesc"),
      variant: "destructive" as const,
      Icon: AlertTriangle,
      iconClass: "text-destructive bg-destructive/10",
    },
  ];

  const themes = [
    { am: t("sampleThemeLoveAm"), en: t("sampleThemeLoveEn") },
    { am: t("sampleThemeCultureAm"), en: t("sampleThemeCultureEn") },
    { am: t("sampleThemeNatureAm"), en: t("sampleThemeNatureEn") },
    { am: t("sampleThemeSpiritAm"), en: t("sampleThemeSpiritEn") },
    { am: t("sampleThemeSocietyAm"), en: t("sampleThemeSocietyEn") },
    { am: t("sampleThemeHistoryAm"), en: t("sampleThemeHistoryEn") },
    { am: t("sampleThemeModernAm"), en: t("sampleThemeModernEn") },
  ];

  return (
    <div className="marketing-landing bg-background text-foreground">
      {/* Hero */}
      <section className="marketing-hero relative isolate overflow-hidden">
        <Image
          src="/images/hero-bg.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center]"
        />
        <div
          aria-hidden="true"
          className="marketing-hero-top-scrim pointer-events-none absolute inset-x-0 top-0 z-[1] h-36"
        />
        <div
          aria-hidden="true"
          className="marketing-hero-scrim pointer-events-none absolute inset-0 z-[1]"
        />
        <div
          aria-hidden="true"
          className="marketing-hero-bottom-fade pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-28 sm:h-36"
        />

        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col px-5 py-5 sm:px-10 sm:py-8 lg:px-14">
          <header className="flex items-center justify-between gap-4">
            <Link
              href="/"
              aria-label="Medbl"
              className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--marketing-hero-ink)]"
            >
              <Logo
                variant="lockup-horizontal"
                className="h-9 text-[var(--marketing-hero-ink)] sm:h-11"
              />
            </Link>

            <nav
              aria-label="Page sections"
              className="hidden items-center gap-7 md:flex"
            >
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "marketing-hero-nav-link text-sm font-medium opacity-85 transition-opacity hover:opacity-100 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--marketing-hero-ink)]",
                    isAmharic && "font-medium",
                  )}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageToggle />
            </div>
          </header>

          <div className="mt-auto flex items-end justify-between gap-8 pb-20 pt-16 sm:pb-24 lg:pb-28">
            <div className="max-w-3xl">
              <p className={cn(eyebrowClass, "marketing-hero-copy mb-5 opacity-95 sm:text-sm")}>
                <span
                  aria-hidden="true"
                  className="inline-block h-px w-8 bg-[var(--marketing-hero-on-image)]/75"
                />
                {t("whatEyebrow")}
              </p>
              <h1
                className={cn(
                  "marketing-hero-copy max-w-3xl text-balance text-4xl font-semibold sm:text-6xl lg:text-[4.5rem]",
                  isAmharic
                    ? "leading-[1.24] tracking-normal"
                    : "leading-[1.06] tracking-tight",
                )}
              >
                {t("headline")}
              </h1>
              <p className="marketing-hero-copy mt-5 max-w-xl text-base leading-7 font-normal opacity-90 sm:text-lg sm:leading-8">
                {t("subhead")}
              </p>
              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
                <Button
                  asChild
                  size="lg"
                  className="h-12 gap-2.5 rounded-lg px-7 text-base font-medium shadow-md transition-transform hover:-translate-y-0.5"
                >
                  <Link href="/signup">
                    {t("joinCommunity")}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Link
                  href="/home"
                  className="marketing-hero-copy group inline-flex h-12 items-center justify-center gap-2.5 px-2 text-base font-medium underline-offset-4 transition-opacity hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--marketing-hero-on-image)]"
                >
                  {t("exploreArchive")}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <a
              href="#about"
              aria-label={t("scrollDown")}
              className="marketing-hero-copy hidden size-12 shrink-0 items-center justify-center rounded-full transition-transform hover:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--marketing-hero-on-image)] sm:inline-flex"
            >
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* About / Editorial Diptych */}
      <section
        id="about"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
        aria-labelledby="about-title"
      >
        <div className="grid items-center gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
          <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 -left-3 right-6 top-6 rounded-2xl border border-border bg-accent/45 sm:-bottom-4 sm:-left-4"
            />
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-sm">
              <Image
                src="/images/dessie.jpeg"
                alt=""
                fill
                sizes="(max-width: 1024px) 90vw, 40vw"
                className="object-cover object-center"
              />
            </div>
          </div>

          <div className="max-w-2xl">
            <p className={cn(eyebrowClass, "mb-4 text-secondary")}>
              <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
              {t("whatEyebrow")}
            </p>
            <h2
              id="about-title"
              className={cn(
                "text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              {t("whatTitle")}
            </h2>
            <p className="mt-6 text-base leading-8 text-muted-foreground sm:text-lg sm:leading-9">
              {isAmharic ? t("purposeAmharic") : t("purposeEnglish")}
            </p>

            <dl className="mt-10 grid gap-7 border-t border-border pt-8 sm:grid-cols-3 sm:gap-6">
              {pillars.map((pillar) => (
                <div key={pillar.numeral} className="space-y-2">
                  <dt className="font-serif text-base font-semibold text-foreground">
                    <span
                      aria-hidden="true"
                      className="mb-1.5 block text-lg font-normal text-primary"
                    >
                      {pillar.numeral}
                    </span>
                    {pillar.title}
                  </dt>
                  <dd className="text-sm leading-6 text-muted-foreground">
                    {pillar.description}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-border bg-accent/60"
        aria-labelledby="how-title"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className={cn(eyebrowClass, "mb-4 text-secondary")}>
                <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
                {t("trustEyebrow")}
              </p>
              <h2
                id="how-title"
                className={cn(
                  "text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                  isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
                )}
              >
                {t("howTitle")}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
              {t("howSubtitle")}
            </p>
          </div>

          <ol className="mt-12 grid gap-6 md:grid-cols-3 lg:gap-7">
            {steps.map(({ numeral, index, title, description, Icon }) => (
              <li
                key={index}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md sm:p-8"
              >
                <div className="mb-8 flex items-center justify-between">
                  <div className="flex items-baseline gap-2.5">
                    <span
                      aria-hidden="true"
                      className="font-serif text-3xl font-medium leading-none text-primary"
                    >
                      {numeral}
                    </span>
                    <span className="font-mono text-xs tracking-widest text-muted-foreground">
                      / {index}
                    </span>
                  </div>
                  <span className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-accent/70 text-secondary transition-colors group-hover:border-primary/30 group-hover:text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-foreground sm:text-[1.35rem]">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">
                  {description}
                </p>
                <span
                  aria-hidden="true"
                  className="mt-8 block h-px w-12 bg-border transition-all duration-300 group-hover:w-20 group-hover:bg-primary"
                />
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Attribution & Trust */}
      <section
        id="trust"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
        aria-labelledby="trust-title"
      >
        <div className="grid items-center gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:gap-20">
          <div>
            <p className={cn(eyebrowClass, "mb-4 text-secondary")}>
              <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
              {t("trustEyebrow")}
            </p>
            <h2
              id="trust-title"
              className={cn(
                "text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              {t("trustTitle")}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              {t("trustDescription")}
            </p>

            <ul className="mt-9 space-y-4">
              {attributionTiers.map(({ key, label, description, variant, Icon, iconClass }) => (
                <li
                  key={key}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:flex-row sm:items-start sm:gap-4 sm:p-5"
                >
                  <span
                    className={cn(
                      "inline-flex size-10 shrink-0 items-center justify-center rounded-full",
                      iconClass,
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1.5">
                    <Badge variant={variant}>{label}</Badge>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 -right-3 left-6 top-6 rounded-2xl border border-border bg-accent/45 sm:-bottom-4 sm:-right-4"
            />
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-sm">
              <Image
                src="/images/harego.jpg"
                alt=""
                fill
                sizes="(max-width: 1024px) 90vw, 38vw"
                className="object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bilingual Themes Overview */}
      <section
        className="border-y border-border bg-accent/35"
        aria-labelledby="themes-title"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-18 lg:px-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={cn(eyebrowClass, "mb-3 text-secondary")}>
                <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
                {t("themesEyebrow")}
              </p>
              <h2
                id="themes-title"
                className={cn(
                  "text-2xl font-medium text-foreground sm:text-3xl",
                  isAmharic ? "leading-[1.3]" : "leading-tight tracking-tight",
                )}
              >
                {t("themesTitle")}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              {t("themesNote")}
            </p>
          </div>

          <ul className="mt-8 flex flex-wrap gap-3">
            {themes.map((theme) => (
              <li
                key={theme.en}
                className="inline-flex items-baseline gap-2.5 rounded-full border border-border bg-card px-5 py-2.5 text-sm shadow-[0_1px_0_0_color-mix(in_oklch,var(--border),transparent_40%)]"
              >
                <span className="font-serif font-medium text-foreground">
                  {isAmharic ? theme.am : theme.en}
                </span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className="text-xs text-muted-foreground">
                  {isAmharic ? theme.en : theme.am}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Community Spread */}
      <section
        id="community"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
        aria-labelledby="community-title"
      >
        <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:grid-cols-[0.95fr_1.05fr]">
          <div className="relative aspect-[4/5] bg-muted lg:aspect-auto lg:min-h-[36rem]">
            <Image
              src="/images/image1.jpeg"
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 46vw"
              className="object-cover object-center"
            />
          </div>

          <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
            <p className={cn(eyebrowClass, "mb-4 text-secondary")}>
              <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
              {t("communityEyebrow")}
            </p>
            <h2
              id="community-title"
              className={cn(
                "text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              {t("communityTitle")}
            </h2>
            <p className="mt-6 max-w-lg text-base leading-8 text-muted-foreground sm:text-lg">
              {t("communityDescription")}
            </p>
            <div className="mt-9 flex items-center gap-6 border-t border-border pt-7">
              <Link
                href="/home"
                className="group inline-flex min-h-11 items-center gap-2.5 text-base font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {t("exploreArchive")}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <span
                aria-hidden="true"
                className="ml-auto font-serif text-lg tracking-widest text-border"
              >
                ።
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative isolate mx-3 mb-3 overflow-hidden rounded-2xl bg-secondary text-secondary-foreground sm:mx-5 sm:mb-5 sm:rounded-[1.25rem]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-xl border border-secondary-foreground/15 sm:inset-5"
        />
        <span
          aria-hidden="true"
          className="marketing-cta-glyph pointer-events-none absolute -bottom-10 right-6 select-none text-[13rem] leading-none sm:-bottom-16 sm:right-12 sm:text-[19rem]"
        >
          መ
        </span>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-9 px-6 py-16 sm:px-10 sm:py-20 lg:flex-row lg:items-center lg:justify-between lg:px-14 lg:py-24">
          <div className="max-w-2xl">
            <p className={cn(eyebrowClass, "mb-4 text-secondary-foreground/80")}>
              <span
                aria-hidden="true"
                className="inline-block h-px w-8 bg-secondary-foreground/45"
              />
              {t("joinArchive")}
            </p>
            <h2
              className={cn(
                "text-balance text-3xl font-medium sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              {t("ctaTitle")}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-secondary-foreground/85 sm:text-lg">
              {t("ctaDescription")}
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-5">
            <Button
              asChild
              size="lg"
              className="h-12 gap-2.5 rounded-lg bg-card px-7 text-base font-medium text-foreground shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-card/90"
            >
              <Link href="/signup">
                {t("createAccount")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Link
              href="/home"
              className="group inline-flex min-h-12 items-center justify-center gap-2 text-base font-semibold text-secondary-foreground underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary-foreground"
            >
              {t("exploreArchive")}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-8 sm:pb-12 sm:pt-10 lg:px-12">
        <div className="flex flex-col gap-8 border-t border-border pt-8 md:flex-row md:items-center md:justify-between">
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

          <nav
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground"
            aria-label="Footer navigation"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-primary"
              >
                {item.label}
              </a>
            ))}
            <Link href="/home" className="transition-colors hover:text-primary">
              {t("exploreArchive")}
            </Link>
            <Link href="/terms" className="transition-colors hover:text-primary">
              {tFooter("terms")}
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-primary">
              {tFooter("privacy")}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
