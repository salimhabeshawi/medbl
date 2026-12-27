import { ogCard } from "@/lib/og/card";
import { getPoem } from "@/lib/public/data";
import { poemLines } from "@/lib/seo/text";
import { parsePoemNumber } from "@/lib/seo/urls";

export async function GET(request: Request, { params }: { params: Promise<{ number: string }> }) {
  const number = parsePoemNumber((await params).number);
  return ogCard(request, async () => {
    const poem = number ? await getPoem(number) : null;
    return poem && {
      title: poem.title,
      lines: poemLines(poem.body),
      footer: poem.poet?.name_am ?? `#${poem.number}`,
    };
  });
}
