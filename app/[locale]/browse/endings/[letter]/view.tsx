import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { T } from "@/components/i18n/localized";
import { LinkChips } from "@/components/link-chips";
import { ListSkeleton } from "@/components/list-skeleton";
import { PageTitle } from "@/components/skeletonize";
import { Card, CardContent } from "@/components/ui/card";
import { outlineOf } from "@/lib/outline";
import {
  listLineEndings,
  listPoemsByLineEnding,
  type EndingPoem,
  type LineEnding,
} from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { endingPath, poemPath } from "@/lib/seo/urls";

export const PAGE_SIZE = 24;
export const nameOf = (letter: string) => `በ«${letter}» የሚያበቁ ስንኞች`;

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

export function EndingCard({ poem }: { poem: EndingPoem }) {
  return (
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
  );
}

/** Everything above the poems, shared by the page and its loading state. */
export async function EndingFrame({
  ending: { letter, family, count },
  children,
}: {
  ending: LineEnding;
  children: React.ReactNode;
}) {
  const others = (await listLineEndings()).filter(
    (ending) => ending.family === family && ending.letter !== letter,
  );
  const heading = <T ns="Hubs" k="endingHeading" values={{ letter }} />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
          { name: nameOf(letter), href: endingPath(letter), label: heading },
        ]}
      />
      <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">{heading}</PageTitle>
      <p className="mb-6 text-sm text-muted-foreground">
        <T ns="Hubs" k="endingCount" values={{ count }} />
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
      {children}
    </div>
  );
}

export async function EndingSkeleton({ ending }: { ending: LineEnding }) {
  const { poems } = await listPoemsByLineEnding(ending.letter, PAGE_SIZE, 0).catch(() => ({ poems: [] }));
  return (
    <EndingFrame ending={ending}>
      <ListSkeleton
        layout="stack"
        total={ending.count}
        perPage={PAGE_SIZE}
        items={poems.map((poem) => (
          <EndingCard
            key={poem.id}
            poem={outlineOf({ ...poem, title: displayTitle(poem.title, poem.opening) })}
          />
        ))}
      />
    </EndingFrame>
  );
}
