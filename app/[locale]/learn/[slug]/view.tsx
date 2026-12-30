import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CardGrid } from "@/components/card-grid";
import { LinkChips } from "@/components/link-chips";
import { PoemCard } from "@/components/poem-card";
import { PageHeader, PageSection, PageShell } from "@/components/page-shell";
import { T } from "@/components/i18n/localized";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { findArticle, publishedArticles, type Article, type Inline } from "@/lib/content/articles";
import { cardOutline } from "@/lib/outline";
import { listPoems, toPoemCard } from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { decodeSegment } from "@/lib/seo/urls";

export function requireArticle(segment: string): Article {
  const article = findArticle(decodeSegment(segment));
  if (!article) notFound();
  return article;
}

const Text = ({ content }: { content: Inline[] }) =>
  content.map((part, index) =>
    typeof part === "string" ? (
      part
    ) : (
      <Link key={index} href={part.href} className="text-primary underline underline-offset-4">
        {part.text}
      </Link>
    ),
  );

/** The article and three loved poems, whose text is left out while loading. */
export async function ArticleView({ article, outlined = false }: { article: Article; outlined?: boolean }) {
  const listed = (await listPoems({ sort: "loved", limit: 3 })).poems;
  const poems = listed.map((poem) =>
    outlined
      ? cardOutline(toPoemCard(poem), displayTitle(poem.title, poem.body))
      : toPoemCard(poem),
  );
  const others = publishedArticles().filter(({ slug }) => slug !== article.slug);
  const path = `/learn/${article.slug}`;

  return (
    <PageShell as="article" width="text" lang="am">
      <Breadcrumbs
        items={[
          { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
          { name: article.title, href: path },
        ]}
      />
      {article.draft ? (
        <Alert className="mb-6 border-border bg-card">
          <AlertDescription>
            <strong><T ns="Hubs" k="draft" /></strong> — <T ns="Hubs" k="draftNote" />
          </AlertDescription>
        </Alert>
      ) : null}
      <PageHeader className="skeleton-keep" title={article.title} />
      <div className="skeleton-keep space-y-5 text-base leading-8">
        {article.blocks.map((block, index) =>
          "h2" in block ? (
            <h2 key={index} className="pt-4 text-2xl font-semibold leading-snug">{block.h2}</h2>
          ) : "ul" in block ? (
            <ul key={index} className="list-disc space-y-2 ps-6">
              {block.ul.map((item, itemIndex) => (
                <li key={itemIndex}><Text content={item} /></li>
              ))}
            </ul>
          ) : (
            <p key={index}><Text content={block.p} /></p>
          ),
        )}
      </div>
      {poems.length > 0 ? (
        <PageSection title={<T ns="Hubs" k="mostLoved" />}>
          <CardGrid>
            {poems.map((poem) => (
              <PoemCard key={poem.poem.id} {...poem} />
            ))}
          </CardGrid>
        </PageSection>
      ) : null}
      {others.length > 0 ? (
        <PageSection title={<T ns="Hubs" k="readMore" />}>
          <LinkChips
            items={others.map(({ slug, title }) => ({ href: `/learn/${slug}`, label: title }))}
          />
        </PageSection>
      ) : null}
    </PageShell>
  );
}
