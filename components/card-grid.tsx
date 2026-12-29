import { T } from "@/components/i18n/localized";

/** The grid of poem or poet cards. `title` names it for screen readers. */
export function CardGrid({ title, children }: { title?: "poems" | "poets"; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {title ? <h2 className="sr-only"><T ns="SearchPage" k={title} /></h2> : null}
      {children}
    </div>
  );
}
