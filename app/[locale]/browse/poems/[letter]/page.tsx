import type { Metadata } from "next";
import { PoemListing } from "@/components/poem-listing";
import { requireLetter } from "@/lib/public/letters";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { letterPath, pagePath, parsePage } from "@/lib/seo/urls";
import { letterListing, nameOf } from "./view";

type Props = {
  params: Promise<{ letter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { letter, count } = await requireLetter("poems", (await params).letter);
  const query = await searchParams;
  const page = parsePage(query.page);
  const suffix = page > 1 ? ` — ገጽ ${page}` : "";
  return publicMetadata({
    path: pagePath(letterPath("poems", letter), page),
    title: pageTitle(`${nameOf(letter)}${suffix}`),
    description: `${nameOf(letter)}${suffix}፦ ${count} ግጥሞች በፊደል ተራ፣ እያንዳንዱ ከገጣሚው ስም እና ከሙሉ ጽሑፉ ጋር በመድብል።`,
    index: Object.keys(query).every((key) => key === "page"),
  });
}

export default async function PoemLetterPage({ params, searchParams }: Props) {
  const { letter } = await requireLetter("poems", (await params).letter);
  return <PoemListing {...letterListing(letter)} page={parsePage((await searchParams).page)} />;
}
