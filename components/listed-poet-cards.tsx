import { PoetCard } from "@/components/poet-card";
import { getPoetHighlights } from "@/lib/poet-highlights";
import { outlineOf } from "@/lib/outline";
import type { ListedPoet } from "@/lib/public/data";

/** One card per listed poet, with reads and the standout poem. */
export async function listedPoetCards(poets: ListedPoet[], { outlined = false } = {}) {
  const highlights = await getPoetHighlights(poets.map(({ id }) => id));
  const show = <V,>(value: V) => (outlined ? outlineOf(value) : value);
  return poets.map((poet) => (
    <PoetCard
      key={poet.id}
      poet={show({
        slug: poet.slug,
        nameAm: poet.name_am,
        nameEn: poet.name_en,
        poems: Number(poet.poems_count),
        likes: Number(poet.likes_count),
        verified: poet.verified,
      })}
      highlight={show(highlights.get(poet.id))}
    />
  ));
}
