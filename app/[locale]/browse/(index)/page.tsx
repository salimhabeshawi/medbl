import { Breadcrumbs } from "@/components/breadcrumbs";
import { LinkChips } from "@/components/link-chips";
import { T } from "@/components/i18n/localized";
import { publishedArticles } from "@/lib/content/articles";
import { listLetters, listLineEndings, type Letter } from "@/lib/public/data";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { endingPath, letterPath } from "@/lib/seo/urls";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/browse",
  title: pageTitle("የአማርኛ ግጥሞች እና የገጣሚዎች ማውጫ"),
  description:
    "አማርኛ ግጥሞችን እና ገጣሚዎችን በመጀመሪያ ፊደላቸው ያግኙ፤ አዳዲስ፣ በዚህ ወር በብዛት የተነበቡ እና በጣም የተወደዱ ግጥሞችን በመድብል ያንብቡ።",
});

const chips = (kind: "poems" | "poets", letters: Letter[]) =>
  letters.map(({ letter, count }) => ({
    href: letterPath(kind, letter),
    label: letter === "#" ? <T ns="Hubs" k="otherLetters" /> : letter,
    count,
  }));

export default async function BrowsePage() {
  const [letters, endings] = await Promise.all([listLetters(), listLineEndings()]);
  const articles = publishedArticles();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[{ name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> }]}
      />
      <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        <T ns="Hubs" k="index" />
      </h1>
      <p className="mb-8 text-sm leading-7 text-muted-foreground">
        <T ns="Hubs" k="indexIntro" />
      </p>
      <section className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="poemsByLetter" /></h2>
        <LinkChips items={chips("poems", letters.poems)} />
      </section>
      <section className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="poetsByLetter" /></h2>
        <LinkChips items={chips("poets", letters.poets)} />
      </section>
      {endings.length > 0 ? (
        <section className="mb-10">
          <h2 className="mb-2 text-2xl font-semibold"><T ns="Hubs" k="linesByEnding" /></h2>
          <p className="mb-4 text-sm leading-7 text-muted-foreground">
            <T ns="Hubs" k="linesByEndingIntro" />
          </p>
          <LinkChips
            items={endings.map(({ letter, count }) => ({ href: endingPath(letter), label: letter, count }))}
          />
        </section>
      ) : null}
      <section className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="collections" /></h2>
        <LinkChips
          items={[
            { href: "/poems", label: <T ns="Hubs" k="newest" /> },
            { href: "/browse/most-viewed", label: <T ns="Hubs" k="mostViewed" /> },
            { href: "/browse/most-loved", label: <T ns="Hubs" k="mostLoved" /> },
            { href: "/categories", label: <T ns="Hubs" k="allCategories" /> },
          ]}
        />
      </section>
      {articles.length > 0 ? (
        <section>
          <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="learn" /></h2>
          <LinkChips
            items={articles.map(({ slug, title }) => ({ href: `/learn/${slug}`, label: title }))}
          />
        </section>
      ) : null}
    </div>
  );
}
