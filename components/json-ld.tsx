import { serializeJsonLd, type JsonLd as Data } from "@/lib/seo/json-ld";

/** Structured data for search engines. The builders are in lib/seo/json-ld.ts. */
export function JsonLd({ data }: { data: Data }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
