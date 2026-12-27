import { Fragment } from "react";

/** The lines a search matched, with the matching words marked. */
export function SearchSnippet({
  parts,
  className,
}: {
  parts: { t: string; h: boolean }[];
  className?: string;
}) {
  return (
    <span lang="am" className={className}>
      {/* One part per line of the poem. */}
      {parts.map(({ t, h }, index) => (
        <Fragment key={index}>
          {index > 0 ? "\n" : null}
          {h ? <mark className="search-hit">{t}</mark> : t}
        </Fragment>
      ))}
    </span>
  );
}
