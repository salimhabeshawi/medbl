import { Breadcrumbs } from "@/components/breadcrumbs";
import { LinkChips } from "@/components/link-chips";
import { PageHeader, PageSection, PageShell } from "@/components/page-shell";
import { T } from "@/components/i18n/localized";
import { publishedArticles } from "@/lib/content/articles";
import { listLetters, listLineEndings, type Letter } from "@/lib/public/data";
import { endingPath, letterPath } from "@/lib/seo/urls";

const chips = (kind: "poems" | "poets", letters: Letter[]) =>
  letters.map(({ letter, count }) => ({
    href: letterPath(kind, letter),
    label: letter === "#" ? <T ns="Hubs" k="otherLetters" /> : letter,
    count,
  }));

/** Shared by the page and its loading state. */
export async function BrowseView() {
  const [letters, endings] = await Promise.all([listLetters(), listLineEndings()]);
  const articles = publishedArticles();
  return (
    <PageShell>
      <Breadcrumbs
        items={[{ name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> }]}
      />
      <PageHeader
        className="skeleton-keep"
        title={<T ns="Hubs" k="index" />}
        intro={<T ns="Hubs" k="indexIntro" />}
      />
      <PageSection className="mt-0 sm:mt-0" title={<T ns="Hubs" k="poemsByLetter" />}>
        <LinkChips items={chips("poems", letters.poems)} />
      </PageSection>
      <PageSection title={<T ns="Hubs" k="poetsByLetter" />}>
        <LinkChips items={chips("poets", letters.poets)} />
      </PageSection>
      {endings.length > 0 ? (
        <PageSection
          title={<T ns="Hubs" k="linesByEnding" />}
          intro={<T ns="Hubs" k="linesByEndingIntro" />}
        >
          <LinkChips
            items={endings.map(({ letter, count }) => ({ href: endingPath(letter), label: letter, count }))}
          />
        </PageSection>
      ) : null}
      <PageSection title={<T ns="Hubs" k="collections" />}>
        <LinkChips
          items={[
            { href: "/poems", label: <T ns="Hubs" k="newest" /> },
            { href: "/browse/most-viewed", label: <T ns="Hubs" k="mostViewed" /> },
            { href: "/browse/most-loved", label: <T ns="Hubs" k="mostLoved" /> },
            { href: "/home#categories", label: <T ns="Hubs" k="allCategories" /> },
          ]}
        />
      </PageSection>
      {articles.length > 0 ? (
        <PageSection title={<T ns="Hubs" k="learn" />}>
          <LinkChips
            items={articles.map(({ slug, title }) => ({ href: `/learn/${slug}`, label: title }))}
          />
        </PageSection>
      ) : null}
    </PageShell>
  );
}
