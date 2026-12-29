import { T } from "@/components/i18n/localized";
import { ListSkeleton } from "@/components/list-skeleton";
import { listedPoetCards } from "@/components/listed-poet-cards";
import { ListingFrame } from "@/components/poem-listing";
import { listPoets } from "@/lib/public/data";
import { LETTER_PAGE_SIZE } from "@/lib/public/letters";
import { letterPath } from "@/lib/seo/urls";

export const nameOf = (letter: string) =>
  letter === "#" ? "በሌሎች ፊደላት የሚጀምሩ ገጣሚዎች" : `በ«${letter}» የሚጀምሩ ገጣሚዎች`;

export const listLetterPoets = (letter: string, page: number) =>
  listPoets({
    sort: "letter",
    letter,
    limit: LETTER_PAGE_SIZE,
    offset: (page - 1) * LETTER_PAGE_SIZE,
  });

/** What the page of a letter and its loading state both show. */
export function PoetLetterFrame({ letter, children }: { letter: string; children: React.ReactNode }) {
  const heading =
    letter === "#" ? (
      <T ns="Hubs" k="otherLetters" />
    ) : (
      <T ns="Hubs" k="letterPoets" values={{ letter }} />
    );
  return (
    <ListingFrame
      heading={heading}
      crumbs={[
        { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
        { name: nameOf(letter), href: letterPath("poets", letter), label: heading },
      ]}
    >
      {children}
    </ListingFrame>
  );
}

export async function PoetLetterSkeleton({ letter }: { letter: string }) {
  const { poets, total } = await listLetterPoets(letter, 1).catch(() => ({ poets: [], total: 0 }));
  return (
    <PoetLetterFrame letter={letter}>
      <ListSkeleton
        total={total}
        perPage={LETTER_PAGE_SIZE}
        items={await listedPoetCards(poets, { outlined: true })}
      />
    </PoetLetterFrame>
  );
}
