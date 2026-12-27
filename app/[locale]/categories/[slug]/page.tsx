import type { Metadata } from "next";
import { PoemListing } from "@/components/poem-listing";
import { LocalizedCategory, T } from "@/components/i18n/localized";
import { categoryLabel, listPoems } from "@/lib/public/data";
import { requireCategory } from "@/lib/public/pages";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, pageTitle, quotedList } from "@/lib/seo/text";
import { categoryPath, pagePath, parsePage } from "@/lib/seo/urls";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const category = await requireCategory((await params).slug);
  const query = await searchParams;
  const page = parsePage(query.page);
  const { poems } = await listPoems({ sort: "loved", categoryId: category.id, limit: 3 });
  const titles = poems.map((poem) => displayTitle(poem.title, poem.body));
  const name = categoryLabel(category);
  return publicMetadata({
    path: pagePath(categoryPath(category.slug), page),
    title: pageTitle(`${name} ግጥሞች${page > 1 ? ` — ገጽ ${page}` : ""}`),
    description: `${category.poem_count} አማርኛ ግጥሞች በ«${name}» መደብ${titles.length ? `፦ ${quotedList(titles)}` : ""}${page > 1 ? `። ገጽ ${page}` : ""}። በመድብል ያንብቡ።`,
    image: `/og/categories/${encodeURIComponent(category.slug)}`,
    index: category.poem_count > 0 && Object.keys(query).every((key) => key === "page"),
  });
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await requireCategory((await params).slug);
  const path = categoryPath(category.slug);
  const label = <LocalizedCategory nameAm={category.name_am} nameEn={category.name_en} />;
  return (
    <PoemListing
      path={path}
      name={`${categoryLabel(category)} ግጥሞች`}
      heading={<>{label} — <T ns="Poems" k="heading" /></>}
      intro={
        category.description_am ?? (
          <T ns="Hubs" k="categoryIntro" values={{ count: category.poem_count }} />
        )
      }
      crumbs={[
        { name: "መደቦች", href: "/categories", label: <T ns="Nav" k="categories" /> },
        { name: categoryLabel(category), href: path, label },
      ]}
      page={parsePage((await searchParams).page)}
      query={{ categoryId: category.id }}
    />
  );
}
