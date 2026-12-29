import { LocalizedCategory, T } from "@/components/i18n/localized";
import { categoryLabel, type PublicCategory } from "@/lib/public/data";
import { categoryPath } from "@/lib/seo/urls";

/** What a category page and its loading state both show. */
export function categoryListing(category: PublicCategory) {
  const path = categoryPath(category.slug);
  const label = <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />;
  return {
    path,
    name: `${categoryLabel(category)} ግጥሞች`,
    heading: <>{label} — <T ns="Poems" k="heading" /></>,
    intro: category.description_am ?? (
      <T ns="Hubs" k="categoryIntro" values={{ count: category.poem_count }} />
    ),
    crumbs: [{ name: categoryLabel(category), href: path, label }],
    query: { categoryId: category.id },
  };
}
