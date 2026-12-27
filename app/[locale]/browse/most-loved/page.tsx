import type { Metadata } from "next";
import { PoemListing } from "@/components/poem-listing";
import { T } from "@/components/i18n/localized";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { pagePath, parsePage } from "@/lib/seo/urls";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const PATH = "/browse/most-loved";
const NAME = "በጣም የተወደዱ አማርኛ ግጥሞች";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const page = parsePage(query.page);
  const suffix = page > 1 ? ` — ገጽ ${page}` : "";
  return publicMetadata({
    path: pagePath(PATH, page),
    title: pageTitle(`${NAME}${suffix}`),
    description: `በመድብል አንባቢያን በብዛት የተወደዱ የአማርኛ ግጥሞች፤ እያንዳንዱ ከገጣሚው ስም እና ከሙሉ ጽሑፉ ጋር።${suffix}`,
    index: Object.keys(query).every((key) => key === "page"),
  });
}

export default async function Page({ searchParams }: Props) {
  return (
    <PoemListing
      path={PATH}
      name={NAME}
      heading={<T ns="Hubs" k="mostLoved" />}
      intro={<T ns="Hubs" k="mostLovedIntro" />}
      crumbs={[
        { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
        { name: NAME, href: PATH, label: <T ns="Hubs" k="mostLoved" /> },
      ]}
      page={parsePage((await searchParams).page)}
      query={{ sort: "loved" }}
    />
  );
}
