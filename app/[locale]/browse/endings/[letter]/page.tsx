import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LinkChips } from "@/components/link-chips";
import { ListPagination } from "@/components/list-pagination";
import { T } from "@/components/i18n/localized";
import { Card, CardContent } from "@/components/ui/card";
import { listLineEndings, listPoemsByLineEnding } from "@/lib/public/data";
import { requireEnding } from "@/lib/public/letters";
import { publicMetadata } from "@/lib/seo/metadata";
import { displayTitle, pageTitle } from "@/lib/seo/text";
import { endingPath, pagePath, parsePage, poemPath } from "@/lib/seo/urls";

type Props = {
  params: Promise<{ letter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const PAGE_SIZE = 24;
const nameOf = (letter: string) => `በ«${letter}» የሚያበቁ ስንኞች`;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { letter, count } = await requireEnding((await params).letter);
  const page = parsePage((await searchParams).page);
  const suffix = page > 1 ? ` — ገጽ ${page}` : "";
  return publicMetadata({
    path: pagePath(endingPath(letter), page),
    title: pageTitle(`${nameOf(letter)}${suffix}`),
    description: `${nameOf(letter)}${suffix}፦ ከ${count} የአማርኛ ግጥሞች የተገኙ ቤት የሚመቱ ስንኞች በመድብል።`,
    // Excerpts for readers looking for a rhyme; the poems themselves are indexed.
    index: false,
  });
}

/** The line as written, with the letter it ends with marked. */
function Line({ text }: { text: string }) {
  const [, start, end, rest] = /^(.*)([\u1200-\u135A])([^\u1200-\u135A]*)$/.exec(text) ?? [];
  return end ? (
    <>
      {start}
      <span className="font-bold text-primary">{end}</span>
      {rest}
    </>
  ) : (
    text
  );
}

export default async function LineEndingPage({ params, searchParams }: Props) {
  const { letter, family } = await requireEnding((await params).letter);
  const page = parsePage((await searchParams).page);
  const [{ poems, total }, endings] = await Promise.all([
    listPoemsByLineEnding(letter, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    listLineEndings(),
  ]);
  if (poems.length === 0) notFound();
  const others = endings.filter((ending) => ending.family === family && ending.letter !== letter);
  const heading = <T ns="Hubs" k="endingHeading" values={{ letter }} />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
          { name: nameOf(letter), href: endingPath(letter), label: heading },
        ]}
      />
      <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">{heading}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        <T ns="Hubs" k="endingCount" values={{ count: total }} />
      </p>
      {others.length > 0 ? (
        <nav aria-labelledby="other-forms" className="mb-8">
          <h2 id="other-forms" className="mb-3 text-sm font-medium text-muted-foreground">
            <T ns="Hubs" k="endingOthers" />
          </h2>
          <LinkChips
            items={others.map((ending) => ({
              href: endingPath(ending.letter),
              label: ending.letter,
              count: ending.count,
            }))}
          />
        </nav>
      ) : null}
      <h2 className="sr-only"><T ns="SearchPage" k="poems" /></h2>
      <ol className="space-y-3">
        {poems.map((poem) => (
          <li key={poem.id}>
            <Card className="content-card border-border bg-card py-0 shadow-none">
              <Link
                href={poemPath({ number: poem.poem_number, slug: poem.slug })}
                className="block rounded-xl"
              >
                <CardContent className="p-4">
                  <h3 className="font-semibold">{displayTitle(poem.title, poem.opening)}</h3>
                  <p className="mt-1 text-sm text-secondary">{poem.poet_name_am}</p>
                  <div className="mt-3 space-y-1 leading-8">
                    {poem.lines.map((line, index) => (
                      <p key={index}><Line text={line} /></p>
                    ))}
                  </div>
                  {poem.line_count > poem.lines.length ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      <T
                        ns="Hubs"
                        k="endingMore"
                        values={{ count: poem.line_count - poem.lines.length }}
                      />
                    </p>
                  ) : null}
                </CardContent>
              </Link>
            </Card>
          </li>
        ))}
      </ol>
      <ListPagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        href={(target) => pagePath(endingPath(letter), target)}
      />
    </div>
  );
}
