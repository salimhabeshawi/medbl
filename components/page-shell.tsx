import Link from "next/link";
import { cn } from "cn";
import { PageTitle } from "@/components/skeletonize";
import { Card, CardContent } from "@/components/ui/card";

/** The three page widths: lists of cards, one thing to look at, and forms or long text. */
const WIDTHS = { list: "max-w-5xl", page: "max-w-4xl", text: "max-w-3xl" };

/** Width and outer spacing of every public page. */
export function PageShell({
  width = "list",
  as: Element = "div",
  lang,
  className,
  children,
}: {
  width?: keyof typeof WIDTHS;
  as?: "div" | "article";
  lang?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Element lang={lang} className={cn("mx-auto w-full px-4 py-8 sm:px-6 sm:py-12", WIDTHS[width], className)}>
      {children}
    </Element>
  );
}

/** Title, a short text, and at most one action. The only page heading there is. */
export function PageHeader({
  title,
  intro,
  children,
  className,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  /** The action beside the title. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 sm:mb-8", className)}>
      <div className="flex items-center justify-between gap-4">
        <PageTitle className="min-w-0 text-3xl leading-tight font-semibold tracking-tight break-words sm:text-4xl">
          {title}
        </PageTitle>
        {children ? <div className="shrink-0">{children}</div> : null}
      </div>
      {intro ? (
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">{intro}</p>
      ) : null}
    </div>
  );
}

/** One part of a page: a heading, perhaps a link to more, and what belongs to it. */
export function PageSection({
  title,
  titleId,
  intro,
  href,
  linkLabel,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode;
  titleId?: string;
  intro?: React.ReactNode;
  href?: string;
  linkLabel?: React.ReactNode;
}) {
  return (
    <section className={cn("mt-12 sm:mt-16", className)} aria-labelledby={titleId} {...props}>
      <div className="skeleton-keep mb-4 sm:mb-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id={titleId} className="min-w-0 text-xl font-semibold tracking-tight sm:text-2xl">
            {title}
          </h2>
          {href ? (
            <Link
              href={href}
              className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {linkLabel}
            </Link>
          ) : null}
        </div>
        {intro ? <p className="mt-2 text-sm leading-7 text-muted-foreground">{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** The small card in the middle of the page: sign in, sign up, and new passwords. */
export function AuthCard({
  back,
  title,
  intro,
  children,
}: {
  back: React.ReactNode;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 justify-center px-4 py-8 sm:items-center sm:py-12">
      <div className="w-full max-w-md">
        {back}
        <Card className="border border-border bg-card py-0 shadow-none ring-0">
          <CardContent className="p-5 sm:p-8">
            <PageTitle className={cn("text-2xl leading-tight font-semibold tracking-tight", intro ? "mb-2" : "mb-6")}>
              {title}
            </PageTitle>
            {intro ? <p className="mb-6 text-sm leading-6 text-muted-foreground">{intro}</p> : null}
            {children}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
