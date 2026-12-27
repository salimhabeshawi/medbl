import Link from "next/link";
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
            className="h-auto rounded-lg px-4 py-2 text-sm hover:bg-accent"
          >
            <Link href={href}>
              {label}
              {count === undefined ? null : (
                <span className="tabular-nums text-muted-foreground">{count}</span>
              )}
            </Link>
          </Badge>
        </li>
      ))}
    </ul>
  );
}
