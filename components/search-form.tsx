"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LIMITS } from "@/lib/limits";

/** Takes one line or a whole pasted stanza. Works without JavaScript too. */
export function SearchForm({ defaultValue }: { defaultValue: string }) {
  const t = useTranslations("SearchPage");
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [pending, startTransition] = useTransition();

  function search() {
    if (!value.trim()) return;
    startTransition(() => router.push(`/search?q=${encodeURIComponent(value.trim())}`));
  }

  return (
    <form
      role="search"
      action="/search"
      onSubmit={(event) => {
        event.preventDefault();
        search();
      }}
      className="flex items-start gap-2"
    >
      <Textarea
        name="q"
        rows={1}
        value={value}
        maxLength={LIMITS.verseQueryMax}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          // Enter searches; Shift+Enter starts a new line of verse.
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            search();
          }
        }}
        placeholder={t("placeholder")}
        aria-label={t("placeholder")}
        className="field-sizing-content max-h-48 min-h-11 flex-1 resize-none py-2.5"
      />
      <Button type="submit" size="lg" disabled={pending} className="h-11">
        {pending ? <LoadingSpinner /> : <Search aria-hidden="true" />}
        <span className="max-sm:sr-only">{t("submit")}</span>
      </Button>
    </form>
  );
}
