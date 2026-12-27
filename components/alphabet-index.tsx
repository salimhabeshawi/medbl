"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Letter, LineEnding } from "@/lib/public/data";
import { endingPath, letterPath } from "@/lib/seo/urls";

// The letters shown, in fidel order. Which spellings share a letter is decided
// by the database (docs/amharic-normalization.md); this is only the display.
const FIDEL = [..."ሀለመረሰሸቀበቨተቸነኘአከኸወዘዠየደጀገጠጨጰጸፈፐ"];

const GRID = "grid grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2";
const CELL = "flex h-14 flex-col items-center justify-center rounded-lg";
const ACTIVE =
  "border border-border bg-background transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function CellText({ letter, count }: { letter: string; count: number }) {
  return (
    <>
      <span className="text-xl font-semibold leading-tight">{letter}</span>
      <span className="text-xs leading-tight tabular-nums text-muted-foreground">{count}</span>
    </>
  );
}

/** Every letter; the ones in use lead somewhere, the others are only faint text. */
function LetterGrid({
  counts,
  cell,
}: {
  counts: Map<string, number>;
  cell: (letter: string, count: number) => React.ReactNode;
}) {
  const extra = [...counts.keys()].filter((letter) => letter !== "#" && !FIDEL.includes(letter));
  return (
    <ul className={GRID}>
      {[...FIDEL, ...extra].map((letter) => {
        const count = counts.get(letter);
        return (
          <li key={letter} aria-hidden={count ? undefined : true}>
            {count ? (
              cell(letter, count)
            ) : (
              <span className={cn(CELL, "text-xl text-muted-foreground/40")}>{letter}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function StartingWith({ kind, letters }: { kind: "poems" | "poets"; letters: Letter[] }) {
  const t = useTranslations("Hubs");
  const others = letters.find(({ letter }) => letter === "#");
  return (
    <>
      <LetterGrid
        counts={new Map(letters.map(({ letter, count }) => [letter, count]))}
        cell={(letter, count) => (
          <Link href={letterPath(kind, letter)} prefetch={false} className={cn(CELL, ACTIVE)}>
            <CellText letter={letter} count={count} />
          </Link>
        )}
      />
      {others ? (
        <Link
          href={letterPath(kind, "#")}
          prefetch={false}
          className="mt-4 inline-block text-sm underline underline-offset-4"
        >
          {t("otherLetters")} ({others.count})
        </Link>
      ) : null}
    </>
  );
}

/** First the letter, then its exact form: ና and ን do not rhyme. */
function EndingWith({ endings }: { endings: LineEnding[] }) {
  const t = useTranslations("Home");
  const [family, setFamily] = useState<string | null>(null);
  const forms = endings.filter((ending) => ending.family === family);
  // How many forms a letter has here: poems would be counted once per form.
  const counts = new Map<string, number>();
  for (const ending of endings) counts.set(ending.family, (counts.get(ending.family) ?? 0) + 1);

  return (
    <>
      <LetterGrid
        counts={counts}
        cell={(letter) => (
          <button
            type="button"
            aria-pressed={letter === family}
            aria-controls="ending-forms"
            onClick={() => setFamily(letter === family ? null : letter)}
            className={cn(
              CELL,
              ACTIVE,
              "w-full cursor-pointer text-xl font-semibold",
              letter === family && "border-primary bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            {letter}
          </button>
        )}
      />
      <div id="ending-forms" aria-live="polite">
        {forms.length > 0 ? (
          <div className="mt-5 border-t border-border pt-5">
            <p className="mb-3 text-sm text-muted-foreground">{t("endingForms")}</p>
            <ul className={GRID}>
              {forms.map(({ letter, count }) => (
                <li key={letter}>
                  <Link href={endingPath(letter)} prefetch={false} className={cn(CELL, ACTIVE)}>
                    <CellText letter={letter} count={count} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </>
  );
}

/** Poems and poets by first letter, and lines by last letter. */
export function AlphabetIndex({
  poems,
  poets,
  endings,
}: {
  poems: Letter[];
  poets: Letter[];
  endings: LineEnding[];
}) {
  const t = useTranslations("Home");
  const tabs = [
    { value: "poems", label: t("alphabetPoems"), hint: t("alphabetPoemsHint"), body: <StartingWith kind="poems" letters={poems} /> },
    { value: "poets", label: t("alphabetPoets"), hint: t("alphabetPoetsHint"), body: <StartingWith kind="poets" letters={poets} /> },
    ...(endings.length > 0
      ? [{ value: "endings", label: t("alphabetEndings"), hint: t("alphabetEndingsHint"), body: <EndingWith endings={endings} /> }]
      : []),
  ];
  return (
    <Tabs defaultValue="poems" className="gap-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <TabsList className="w-full group-data-[orientation=horizontal]/tabs:h-10 sm:max-w-md">
        {tabs.map(({ value, label }) => (
          <TabsTrigger key={value} value={value}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(({ value, hint, body }) => (
        <TabsContent key={value} value={value}>
          <p className="mb-4 text-sm leading-6 text-muted-foreground">{hint}</p>
          {body}
        </TabsContent>
      ))}
    </Tabs>
  );
}
