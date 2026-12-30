import { SearchX } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <Card className="border border-dashed border-border bg-transparent py-0 shadow-none ring-0">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <SearchX className="mb-3 size-7 text-primary" aria-hidden="true" />
        <p className="font-serif text-lg font-semibold">{title}</p>
        {description ? (
          <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
