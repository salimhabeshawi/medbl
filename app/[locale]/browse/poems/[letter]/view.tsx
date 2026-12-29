import { T } from "@/components/i18n/localized";
import { LETTER_PAGE_SIZE } from "@/lib/public/letters";
import { letterPath } from "@/lib/seo/urls";

export const nameOf = (letter: string) =>
  letter === "#" ? "በሌሎች ፊደላት የሚጀምሩ ግጥሞች" : `በ«${letter}» የሚጀምሩ አማርኛ ግጥሞች`;

/** What the page of a letter and its loading state both show. */
export function letterListing(letter: string) {
  const path = letterPath("poems", letter);
  const heading =
    letter === "#" ? (
      <T ns="Hubs" k="otherLetters" />
    ) : (
      <T ns="Hubs" k="letterPoems" values={{ letter }} />
    );
  return {
    path,
    name: nameOf(letter),
    heading,
    crumbs: [
      { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
      { name: nameOf(letter), href: path, label: heading },
    ],
    pageSize: LETTER_PAGE_SIZE,
    query: { sort: "letter" as const, letter },
  };
}
