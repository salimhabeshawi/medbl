import { NextResponse, type NextRequest } from "next/server";
import { listPoems } from "@/lib/public/data";
import { searchEverything, searchPoets, type FoundPoem, type SnippetPart } from "@/lib/public/search";
import { displayTitle } from "@/lib/seo/text";
import { categoryPath, isUuid, poemPath, poetPath } from "@/lib/seo/urls";
import type { SuggestedPoet, Suggestions } from "@/lib/suggestions";

export const dynamic = "force-dynamic";

const MAX_LIMIT = 30;

function answer(suggestions: Partial<Suggestions>) {
  return NextResponse.json(
    { poems: [], poets: [], categories: [], ...suggestions } satisfies Suggestions,
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}

function refusal(reason: "error" | "rate-limited") {
  return NextResponse.json(
    { reason },
    { status: reason === "rate-limited" ? 429 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

type PoemRow = Pick<FoundPoem, "poem_number" | "slug" | "title" | "body" | "poet_name_am">;

const toPoem = (poem: PoemRow, snippet: SnippetPart[]) => ({
  href: poemPath({ number: poem.poem_number, slug: poem.slug }),
  title: displayTitle(poem.title, poem.body),
  poet: poem.poet_name_am,
  snippet,
});

const toPoet = (poet: { id: string; slug: string; name_am: string | null; name_en: string | null }): SuggestedPoet => ({
  id: poet.id,
  href: poetPath(poet.slug),
  nameAm: poet.name_am ?? poet.name_en ?? "",
  nameEn: poet.name_en,
});

/** Answers for every search box: ?q=, and optionally kind=poets, category, limit. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") ?? "").trim();
  const category = params.get("category") ?? "";
  const categoryId = isUuid(category) ? category : undefined;
  const limit = Math.min(Math.max(Math.trunc(Number(params.get("limit"))) || 6, 1), MAX_LIMIT);

  if (params.get("kind") === "poets") {
    const result = await searchPoets(query, limit);
    return result.ok ? answer({ poets: result.poets.map(toPoet) }) : refusal(result.reason);
  }

  // Only a category was chosen: its newest poems.
  if (!query && categoryId) {
    try {
      const { poems } = await listPoems({ categoryId, limit });
      return answer({
        poems: poems
          .filter((poem) => poem.attribution_status !== "disputed")
          .map((poem) =>
            toPoem(
              poem,
              poem.body.split("\n").filter((line) => line.trim()).slice(0, 3).map((t) => ({ t, h: false })),
            ),
          ),
      });
    } catch {
      return refusal("error");
    }
  }

  const result = await searchEverything(query, { limit, categoryId });
  if (!result.ok) return refusal(result.reason);
  return answer({
    poems: result.poems.map((poem) => toPoem(poem, poem.snippet ?? [])),
    poets: result.poets.map(toPoet),
    categories: result.categories.map(({ slug, name_am, name_en }) => ({
      href: categoryPath(slug),
      nameAm: name_am,
      nameEn: name_en,
    })),
  });
}
