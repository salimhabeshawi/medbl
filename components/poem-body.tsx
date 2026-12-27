import { Fragment } from "react";
import { poemStanzas } from "@/lib/seo/text";

/**
 * The poem, exactly as written: one paragraph per stanza, one line break per
 * verse line, and nothing else inside. Each stanza can be linked as
 * #stanza-1, #stanza-2, and so on.
 */
export function PoemBody({ body }: { body: string }) {
  return (
    <div
      lang="am"
      className="space-y-9 whitespace-pre-wrap text-center text-lg leading-9 text-foreground [font-size:calc(1.125rem*var(--verse-scale,1))]"
    >
      {poemStanzas(body).map((lines, index) => (
        <p key={index} id={`stanza-${index + 1}`} className="scroll-mt-24">
          {lines.map((line, lineIndex) => (
            <Fragment key={lineIndex}>
              {lineIndex > 0 ? <br /> : null}
              {line}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}
