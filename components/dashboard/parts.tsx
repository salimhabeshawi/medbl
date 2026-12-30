import { cn } from "cn";
import { PageTitle } from "@/components/skeletonize";

/** Title of a dashboard page, one line on what it is for, and its actions on the right. */
export function DashboardHeader({
  title,
  intro,
  children,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <PageTitle className="font-sans text-2xl leading-tight font-semibold tracking-tight">
          {title}
        </PageTitle>
        {intro ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">{intro}</p>
        ) : null}
      </div>
      {children}
    </header>
  );
}

/** The box everything on the dashboard sits in. */
export function Panel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "min-w-0 overflow-clip rounded-xl border border-border bg-card text-sm text-card-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function PanelHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-b border-border px-4 py-4 sm:px-6", className)} {...props} />;
}

export function PanelBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("px-4 py-5 sm:px-6", className)} {...props} />;
}

/** Where the decision is made: a tinted strip at the bottom of a panel. */
export function PanelFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("border-t border-border bg-accent/25 px-4 py-4 sm:px-6", className)} {...props} />
  );
}

/** Rows in one panel, with a line between them. */
export function PanelList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "divide-y divide-border overflow-hidden rounded-xl border border-border bg-card text-sm text-card-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** One row: what it is on the left, what can be done on the right, or below on phones. */
export function PanelRow({
  actions,
  children,
  className,
  ...props
}: React.ComponentProps<"li"> & { actions?: React.ReactNode }) {
  return (
    <li
      data-slot="card"
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6", className)}
      {...props}
    >
      <div className="min-w-0 flex-1 basis-56">{children}</div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </li>
  );
}

/** The choices that narrow a list, as links in one box. */
export function FilterBar({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      className={cn("flex w-fit flex-wrap gap-1 rounded-lg border border-border bg-card p-1", className)}
      {...props}
    />
  );
}
