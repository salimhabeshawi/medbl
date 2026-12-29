import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { Badge } from "@/components/ui/badge";

/** A row of plain links, each with an optional number behind it. */
export function LinkChips({
  items,
}: {
  items: { href: string; label: React.ReactNode; count?: number }[];
}) {
  return (
    <ul className="flex flex-wrap gap-3">
      {items.map(({ href, label, count }) => (
        <li key={href}>
          <Badge
            asChild
            variant="outline"
            className="relative h-auto rounded-lg px-4 py-2 text-sm hover:bg-accent"
          >
            <Link href={href}>
              {label}
              {count === undefined ? null : (
                <span className="tabular-nums text-muted-foreground">{count}</span>
              )}
              <LinkPending className="inset-y-0 bottom-0 right-1 my-auto flex items-center" />
            </Link>
          </Badge>
        </li>
      ))}
    </ul>
  );
}
