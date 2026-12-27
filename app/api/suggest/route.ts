import { NextResponse, type NextRequest } from "next/server";
import { searchEverything } from "@/lib/public/search";
import { displayTitle } from "@/lib/seo/text";
import { categoryPath, poemPath, poetPath } from "@/lib/seo/urls";

export const dynamic = "force-dynamic";

/** Suggestions for the search box in the header. */
export async function GET(request: NextRequest) {
  const result = await searchEverything(request.nextUrl.searchParams.get("q") ?? "", { limit: 6 });
  if (!result.ok) {
    return NextResponse.json(
      { reason: result.reason },
      { status: result.reason === "rate-limited" ? 429 : 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(
    {
      total: result.total,
      poems: result.poems.map((poem) => ({
        href: poemPath({ number: poem.poem_number, slug: poem.slug }),
        title: displayTitle(poem.title, poem.body),
        poet: poem.poet_name_am,
        snippet: poem.snippet ?? [],
      })),
      poets: result.poets.map((poet) => ({
        href: poetPath(poet.slug),
        nameAm: poet.name_am,
        nameEn: poet.name_en,
      })),
      categories: result.categories.map((category) => ({
        href: categoryPath(category.slug),
        nameAm: category.name_am,
        nameEn: category.name_en,
      })),
    },
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}
