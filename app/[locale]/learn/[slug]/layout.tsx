import { Blank, SkeletonSlot } from "@/components/skeletonize";
import { ArticleView, requireArticle } from "./view";

export default async function ArticleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const article = requireArticle((await params).slug);
  return (
    <SkeletonSlot skeleton={<Blank><ArticleView article={article} outlined /></Blank>}>
      {children}
    </SkeletonSlot>
  );
}
