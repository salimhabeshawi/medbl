import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { articleLd } from "@/lib/seo/json-ld";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { absoluteUrl, siteOrigin } from "@/lib/seo/urls";
import { ArticleView, requireArticle } from "./view";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = requireArticle((await params).slug);
  return publicMetadata({
    path: `/learn/${article.slug}`,
    title: pageTitle(article.title),
    description: article.description,
    type: "article",
    index: !article.draft,
  });
}

export default async function ArticlePage({ params }: Params) {
  const article = requireArticle((await params).slug);
  return (
    <>
      {article.draft ? null : (
        <JsonLd
          data={articleLd({
            origin: siteOrigin(),
            url: absoluteUrl(`/learn/${article.slug}`),
            title: article.title,
            description: article.description,
          })}
        />
      )}
      <ArticleView article={article} />
    </>
  );
}
