"use client";

import { useEffect, useRef, type CSSProperties } from "react";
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
import { CountUp } from "@/components/count-up";
import type { SiteTotals } from "@/lib/public/data";

/** Position in a group, for motion that runs through it one by one. */
const order = (index: number, count = 1) =>
  ({ "--i": index, "--n": count }) as CSSProperties;

/** Text whose words come into focus one after another as the reader scrolls. */
function Words({ children }: { children: string }) {
  const words = children.split(/\s+/).filter(Boolean);
  return words.map((word, index) => (
    // The space stays outside the span, so lines break and copy as usual.
    <span key={index}>
      <span className="motion-word" style={order(index, words.length)}>
        {word}
      </span>{" "}
    </span>
  ));
}

/**
 * The motion follows the scroll position in CSS (globals.css, "Landing motion").
 * Browsers without scroll timelines get a simple reveal instead. Nothing is
 * hidden before this runs, so the page never depends on it.
 */
function useRevealFallback() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      CSS.supports("animation-timeline: view()") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const items = [...(root.current?.querySelectorAll<HTMLElement>("[data-motion]") ?? [])];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          (target as HTMLElement).dataset.motion = "in";
          observer.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const item of items) {
      if (item.getBoundingClientRect().top < window.innerHeight) continue;
      item.dataset.motion = "waiting";
      observer.observe(item);
    }
    return () => {
      observer.disconnect();
      for (const item of items) item.dataset.motion = "";
    };
  }, []);
  return root;
}

export function MarketingLanding({ totals }: { totals: SiteTotals | null }) {
  const root = useRevealFallback();
  const locale = useLocale();
  const isAmharic = locale === "am";
  const t = useTranslations("Landing");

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

  // A zero says nothing about the collection, so it is left out.
  const figures = [
    { label: t("statsPoems"), value: totals?.poems ?? 0 },
    { label: t("statsPoets"), value: totals?.poets ?? 0 },
    { label: t("statsReads"), value: totals?.reads ?? 0 },
    { label: t("statsFavorites"), value: totals?.favorites ?? 0 },
  ].filter((figure) => figure.value > 0);

  // One numeral system at a time, following the language.
  const numerals = isAmharic ? ["፩", "፪", "፫"] : ["1", "2", "3"];

  const pillars = [
    {
      numeral: numerals[0],
      title: t("pillarPoetsTitle"),
      description: t("pillarPoetsDesc"),
    },
    {
      numeral: numerals[1],
      title: t("pillarBilingualTitle"),
      description: t("pillarBilingualDesc"),
    },
    {
      numeral: numerals[2],
      title: t("pillarCuratedTitle"),
      description: t("pillarCuratedDesc"),
    },
  ];

  const steps = [
    {
      numeral: numerals[0],
      title: t("readTitle"),
      description: t("readDescription"),
      Icon: BookOpen,
    },
    {
      numeral: numerals[1],
      title: t("contributeTitle"),
      description: t("contributeDescription"),
      Icon: Feather,
    },
    {
      numeral: numerals[2],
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
      variant: "verified" as const,
      Icon: BadgeCheck,
      iconClass: "text-status-verified-ink bg-status-verified/15",
    },
    {
      key: "community",
      label: t("communityLabel"),
      description: t("communityDesc"),
      variant: "community" as const,
      Icon: Users,
      iconClass: "text-status-community-ink bg-status-community/15",
    },
    {
      key: "disputed",
      label: t("disputedLabel"),
      description: t("disputedDesc"),
      variant: "disputed" as const,
      Icon: AlertTriangle,
      iconClass: "text-status-disputed-ink bg-status-disputed/15",
    },
  ];

  const themes = (
    ["Love", "Culture", "Nature", "Spirit", "Society", "History", "Modern"] as const
  ).map((theme) => t(isAmharic ? `sampleTheme${theme}Am` : `sampleTheme${theme}En`));

  return (
    <div ref={root} className="marketing-landing bg-background text-foreground">
      {/* Hero */}
      <section
        className="marketing-hero relative isolate overflow-hidden"
        // The page slides over the hero, so a link reached with the keyboard
        // could be focused underneath it.
        onFocus={(event) => {
          if (window.scrollY > 0 && event.target.matches(":focus-visible")) {
            window.scrollTo({ top: 0 });
          }
        }}
      >
        <div aria-hidden="true" className="motion-hero-photo absolute inset-0">
          <Image
            src="/images/hero-bg.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[72%_center]"
          />
          {/* A tiny copy, blurred once and faded in: far cheaper than blurring
              the full photo again on every frame. */}
          <Image
            src="/images/hero-bg.jpg"
            alt=""
            fill
            sizes="64px"
            className="motion-hero-blur object-cover object-[72%_center]"
          />
        </div>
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

          <div className="motion-hero-copy mt-auto flex items-end justify-between gap-8 pb-20 pt-16 sm:pb-24 lg:pb-28">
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
                  <Link href="/signup" prefetch={false}>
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

      <div className="motion-sheet">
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
              className="motion-rise pointer-events-none absolute -bottom-3 -left-3 right-6 top-6 rounded-2xl border border-border bg-accent/45 sm:-bottom-4 sm:-left-4"
            />
            <div data-motion="" className="motion-photo relative aspect-[3/4] overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-sm">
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
              data-motion=""
              id="about-title"
              className={cn(
                "motion-words text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              <Words>{t("whatTitle")}</Words>
            </h2>
            <p data-motion="" className="motion-words motion-words-read mt-6 text-base leading-8 text-muted-foreground sm:text-lg sm:leading-9">
              <Words>{isAmharic ? t("purposeAmharic") : t("purposeEnglish")}</Words>
            </p>
            {/* For readers who know the site by its Latin name. */}
            <p lang="en" className="mt-4 text-sm text-muted-foreground">
              Medbl — Amharic poetry collection.
            </p>

            <dl className="mt-10 grid gap-7 border-t border-border pt-8 sm:grid-cols-3 sm:gap-6">
              {pillars.map((pillar, position) => (
                <div
                  key={pillar.numeral}
                  data-motion=""
                  style={order(position)}
                  className="motion-rise space-y-2"
                >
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

      {/* The collection in numbers */}
      {figures.length > 0 && (
        <section
          id="numbers"
          aria-labelledby="numbers-title"
          className="border-t border-border"
        >
          <div className="mx-auto max-w-4xl px-4 py-16 sm:px-8 sm:py-24">
            <h2
              id="numbers-title"
              data-motion=""
              className={cn(
                "motion-words text-balance text-center text-3xl font-medium text-foreground sm:text-4xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              <Words>{t("statsTitle")}</Words>
            </h2>
            <dl
              className={cn(
                "motion-stage mt-10 grid gap-3 sm:mt-12 sm:gap-5",
                figures.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "auto-cols-fr grid-flow-col",
              )}
              // All the numbers share one size, small enough for the longest.
              style={
                {
                  "--chars": Math.max(...figures.map(({ value }) => value.toLocaleString("en").length)),
                } as CSSProperties
              }
            >
              {figures.map(({ label, value }, position) => (
                <div
                  key={label}
                  data-motion=""
                  style={order(position)}
                  className="motion-card flex flex-col-reverse items-center gap-2 rounded-2xl border border-border bg-card px-3 py-6 text-center shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-primary/45 hover:shadow-md sm:py-8"
                >
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="landing-figure w-full font-sans font-semibold tracking-tight text-foreground tabular-nums">
                    <CountUp value={value} delay={position * 120} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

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
              data-motion=""
                id="how-title"
                className={cn(
                  "motion-words text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                  isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
                )}
              >
                <Words>{t("howTitle")}</Words>
              </h2>
            </div>
            <p data-motion="" className="motion-rise max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
              {t("howSubtitle")}
            </p>
          </div>

          <ol className="motion-stage mt-12 grid gap-6 md:grid-cols-3 lg:gap-7">
            {steps.map(({ numeral, title, description, Icon }, position) => (
              <li
                key={numeral}
                data-motion=""
                style={order(position)}
                className="motion-card group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md sm:p-8"
              >
                <div className="mb-8 flex items-center justify-between">
                  <span
                    aria-hidden="true"
                    className="font-serif text-3xl font-medium leading-none text-primary"
                  >
                    {numeral}
                  </span>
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
              data-motion=""
              id="trust-title"
              className={cn(
                "motion-words text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              <Words>{t("trustTitle")}</Words>
            </h2>
            <p data-motion="" className="motion-rise mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              {t("trustDescription")}
            </p>

            <ul className="mt-9 space-y-4">
              {attributionTiers.map(({ key, label, description, variant, Icon, iconClass }) => (
                <li
                  key={key}
                  data-motion=""
                  className="motion-slide flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:flex-row sm:items-start sm:gap-4 sm:p-5"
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
              className="motion-rise pointer-events-none absolute -bottom-3 -right-3 left-6 top-6 rounded-2xl border border-border bg-accent/45 sm:-bottom-4 sm:-right-4"
            />
            <div data-motion="" className="motion-photo relative aspect-[3/4] overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-sm">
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
          <div className="flex flex-col items-center gap-4 text-center">
            <div>
              <p className={cn(eyebrowClass, "mb-3 text-secondary")}>
                <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
                {t("themesEyebrow")}
                <span aria-hidden="true" className="inline-block h-px w-8 bg-primary" />
              </p>
              <h2
              data-motion=""
                id="themes-title"
                className={cn(
                  "motion-words text-balance text-2xl font-medium text-foreground sm:text-3xl",
                  isAmharic ? "leading-[1.3]" : "leading-tight tracking-tight",
                )}
              >
                <Words>{t("themesTitle")}</Words>
              </h2>
            </div>
            <p data-motion="" className="motion-rise max-w-md text-balance text-sm leading-6 text-muted-foreground">
              {t("themesNote")}
            </p>
          </div>

          <ul className="mx-auto mt-7 flex max-w-3xl flex-wrap justify-center gap-y-2">
            {/* Plain words on purpose: as pills, people took them for buttons. */}
            {themes.map((theme, position) => (
              <li
                key={theme}
                data-motion=""
                style={order(position)}
                className="motion-chip text-sm font-medium text-status-community-ink sm:text-base"
              >
                {theme}
                {position < themes.length - 1 && (
                  <span aria-hidden="true" className="mx-2.5 opacity-60 sm:mx-3.5">
                    ·
                  </span>
                )}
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
        <div data-motion="" className="motion-panel grid overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:grid-cols-[0.95fr_1.05fr]">
          <div className="motion-photo motion-photo-inset relative aspect-[4/5] overflow-hidden bg-muted lg:aspect-auto lg:min-h-[36rem]">
            <Image
              src="/images/image2.jpeg"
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
              data-motion=""
              id="community-title"
              className={cn(
                "motion-words text-balance text-3xl font-medium text-foreground sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              <Words>{t("communityTitle")}</Words>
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
      <section data-motion="" className="motion-panel motion-cta relative isolate mx-3 mb-3 overflow-hidden rounded-2xl bg-secondary text-secondary-foreground sm:mx-5 sm:mb-5 sm:rounded-[1.25rem]">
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
              data-motion=""
              className={cn(
                "motion-words text-balance text-3xl font-medium sm:text-4xl lg:text-5xl",
                isAmharic ? "leading-[1.3]" : "leading-[1.12] tracking-tight",
              )}
            >
              <Words>{t("ctaTitle")}</Words>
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
              <Link href="/signup" prefetch={false}>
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
      </div>
    </div>
  );
}
