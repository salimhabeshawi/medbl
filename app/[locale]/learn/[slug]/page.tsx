import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { LinkChips } from "@/components/link-chips";
import { PoemCard } from "@/components/poem-card";
import { T } from "@/components/i18n/localized";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { findArticle, publishedArticles, type Inline } from "@/lib/content/articles";
import { listPoems, toPoemCard } from "@/lib/public/data";
import { articleLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, decodeSegment, siteOrigin } from "@/lib/seo/urls";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

type Params = { params: Promise<{ slug: string }> };

async function loadArticle(params: Params["params"]) {
  const article = findArticle(decodeSegment((await params).slug));
  if (!article) notFound();
  return article;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = await loadArticle(params);
  return publicMetadata({
    path: `/learn/${article.slug}`,
    title: pageTitle(article.title),
    description: article.description,
    type: "article",
    index: !article.draft,
  });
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

export default async function ArticlePage({ params }: Params) {
  const article = await loadArticle(params);
  const { poems } = await listPoems({ sort: "loved", limit: 3 });
  const others = publishedArticles().filter(({ slug }) => slug !== article.slug);
  const path = `/learn/${article.slug}`;

  return (
    <article lang="am" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {article.draft ? null : (
        <JsonLd
          data={articleLd({
            origin: siteOrigin(),
            url: absoluteUrl(path),
            title: article.title,
            description: article.description,
          })}
        />
      )}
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
      <h1 className="mb-6 text-3xl font-semibold leading-tight sm:text-4xl">{article.title}</h1>
      <div className="space-y-5 text-base leading-8">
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
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="mostLoved" /></h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {poems.map((poem) => (
              <PoemCard key={poem.id} {...toPoemCard(poem)} />
            ))}
          </div>
        </section>
      ) : null}
      {others.length > 0 ? (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-semibold"><T ns="Hubs" k="readMore" /></h2>
          <LinkChips
            items={others.map(({ slug, title }) => ({ href: `/learn/${slug}`, label: title }))}
          />
        </section>
      ) : null}
    </article>
  );
}
