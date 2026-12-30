"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/loading-spinner";

/**
 * Text search inside a list the page already shows, kept in `?q=`. Unlike
 * UniversalSearch it narrows that list instead of searching the whole site.
 */
export function ListSearch({
  value: initialValue,
  placeholderKey,
  collapsible = false,
}: {
  value: string;
  placeholderKey: { ns: string; k: string };
  /** On phones only an icon, which opens the field when tapped. */
  collapsible?: boolean;
}) {
  const t = useTranslations(placeholderKey.ns);
  const placeholder = t(placeholderKey.k);
  const router = useRouter();
  const pathname = usePublicPathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(!collapsible || Boolean(initialValue));
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function apply(next: string) {
    if (timer.current) clearTimeout(timer.current);
    const params = new URLSearchParams(searchParams.toString());
    if (next.trim()) params.set("q", next.trim());
    else params.delete("q");
    params.delete("page");
    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  return (
    <>
    {open ? null : (
      <Button
        type="button"
        variant="outline"
        aria-label={placeholder}
        className="size-11 bg-card p-0 sm:hidden"
        onClick={() => {
          // Phones open the keyboard only if the focus moves during the tap.
          flushSync(() => setOpen(true));
          input.current?.focus();
        }}
      >
        <Search className="size-4" />
      </Button>
    )}
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        apply(value);
      }}
      className={`relative min-w-0 flex-1 ${open ? "" : "max-sm:hidden"}`}
    >
      {pending ? (
        <LoadingSpinner className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      ) : (
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
      )}
      <Input
        ref={input}
        type="search"
        name="q"
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => apply(next), 300);
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-11 pl-9"
      />
    </form>
    </>
  );
}
