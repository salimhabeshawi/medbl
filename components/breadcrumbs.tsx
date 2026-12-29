import { Fragment } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { T } from "@/components/i18n/localized";
import { JsonLd } from "@/components/json-ld";
import { NotWhileLoading } from "@/components/skeletonize";
import { breadcrumbLd } from "@/lib/seo/json-ld";
import { absoluteUrl } from "@/lib/seo/urls";

export type Crumb = {
  /** Always Amharic: this is what search engines are told. */
  name: string;
  href: string;
  /** What the reader sees, when it follows the interface language. */
  label?: React.ReactNode;
};

/** Visible trail plus the same trail as structured data. The last crumb is this page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const trail: Crumb[] = [
    { name: "መድብል", href: "/", label: <T ns="Hubs" k="crumbHome" /> },
    ...items,
  ];
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <Fragment key={crumb.href}>
              <li className="min-w-0 max-w-full">
                {last ? (
                  <span aria-current="page" className="line-clamp-1 break-words">
                    {crumb.label ?? crumb.name}
                  </span>
                ) : (
                  <Link href={crumb.href} className="underline-offset-4 hover:text-primary hover:underline">
                    {crumb.label ?? crumb.name}
                  </Link>
                )}
              </li>
              {last ? null : (
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
      <NotWhileLoading>
        <JsonLd
          data={breadcrumbLd(trail.map(({ name, href }) => ({ name, url: absoluteUrl(href) })))}
        />
      </NotWhileLoading>
    </nav>
  );
}
