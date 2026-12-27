import type { Metadata } from "next";
import { PoemListing } from "@/components/poem-listing";
import { T } from "@/components/i18n/localized";
import { LETTER_PAGE_SIZE, requireLetter } from "@/lib/public/letters";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { letterPath, pagePath, parsePage } from "@/lib/seo/urls";

type Props = {
  params: Promise<{ letter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const nameOf = (letter: string) =>
  letter === "#" ? "በሌሎች ፊደላት የሚጀምሩ ግጥሞች" : `በ«${letter}» የሚጀምሩ አማርኛ ግጥሞች`;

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
  const path = letterPath("poems", letter);
  const heading =
    letter === "#" ? (
      <T ns="Hubs" k="otherLetters" />
    ) : (
      <T ns="Hubs" k="letterPoems" values={{ letter }} />
    );
  return (
    <PoemListing
      path={path}
      name={nameOf(letter)}
      heading={heading}
      crumbs={[
        { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
        { name: nameOf(letter), href: path, label: heading },
      ]}
      page={parsePage((await searchParams).page)}
      pageSize={LETTER_PAGE_SIZE}
      query={{ sort: "letter", letter }}
    />
  );
}
