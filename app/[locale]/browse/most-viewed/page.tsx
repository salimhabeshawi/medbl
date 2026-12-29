import type { Metadata } from "next";
import { PoemListing } from "@/components/poem-listing";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { pagePath, parsePage } from "@/lib/seo/urls";
import { listing } from "./view";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const { path: PATH, name: NAME } = listing;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const page = parsePage(query.page);
  const suffix = page > 1 ? ` — ገጽ ${page}` : "";
  return publicMetadata({
    path: pagePath(PATH, page),
    title: pageTitle(`${NAME}${suffix}`),
    description: `ባለፉት 30 ቀናት አንባቢያን በመድብል ላይ በብዛት የከፈቷቸው የአማርኛ ግጥሞች፤ እያንዳንዱ ከገጣሚው ስም እና ከሙሉ ጽሑፉ ጋር።${suffix}`,
    index: Object.keys(query).every((key) => key === "page"),
  });
}

export default async function Page({ searchParams }: Props) {
  return <PoemListing {...listing} page={parsePage((await searchParams).page)} />;
}
