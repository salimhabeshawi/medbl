import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { LinkChips } from "@/components/link-chips";
import { LocalizedCategory, LocalizedEmptyState, T } from "@/components/i18n/localized";
import { categoryLabel, listCategories } from "@/lib/public/data";
import { collectionLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, categoryPath } from "@/lib/seo/urls";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/categories",
  title: pageTitle("አማርኛ ግጥሞች በመደብ"),
  description:
    "የአማርኛ ግጥሞችን በመደብ ያስሱ፦ ፍቅር፣ ባህል፣ ተፈጥሮ፣ መንፈሳዊነት፣ ህብረተሰብ፣ ታሪክ እና ሌሎችም። እያንዳንዱ ግጥም ከገጣሚው ጋር በመድብል።",
});

export default async function CategoriesPage() {
  const categories = await listCategories();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={collectionLd({
          url: absoluteUrl("/categories"),
          name: "የግጥም መደቦች",
          items: categories.map((category) => ({
            name: categoryLabel(category),
            url: absoluteUrl(categoryPath(category.slug)),
          })),
        })}
      />
      <Breadcrumbs
        items={[{ name: "መደቦች", href: "/categories", label: <T ns="Nav" k="categories" /> }]}
      />
      <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        <T ns="Nav" k="categories" />
      </h1>
      <p className="mb-8 text-sm leading-7 text-muted-foreground">
        <T ns="Hubs" k="categoriesIntro" />
      </p>
      {categories.length > 0 ? (
        <LinkChips
          items={categories.map((category) => ({
            href: categoryPath(category.slug),
            label: <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />,
            count: category.poem_count,
          }))}
        />
      ) : (
        <LocalizedEmptyState ns="Home" titleKey="noCategoriesTitle" descKey="noCategoriesDesc" />
      )}
    </div>
  );
}
