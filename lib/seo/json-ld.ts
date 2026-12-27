/**
 * Structured data builders. Allowed types: Organization, WebSite, CreativeWork,
 * Person, CollectionPage, ItemList, BreadcrumbList, Article. Never add ratings,
 * reviews, FAQs, products, or view and like counts. No "@/" value imports.
 */
export type JsonLd = { "@context": "https://schema.org"; "@type": string } & Record<string, unknown>;

const LANGUAGE = "am";

/** JSON for a <script> element. "<" is escaped, so text can never close it. */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const thing = (type: string, fields: Record<string, unknown>): JsonLd => ({
  "@context": "https://schema.org",
  "@type": type,
  ...Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  ),
});

export function organizationLd(origin: string, sameAs: string[] = []): JsonLd {
  return thing("Organization", {
    "@id": `${origin}/#organization`,
    name: "Medbl",
    alternateName: "መድብል",
    url: `${origin}/`,
    logo: `${origin}/brand/medbl-mark-color-512.png`,
    sameAs: sameAs.length ? sameAs : undefined,
  });
}

export function webSiteLd(origin: string): JsonLd {
  return thing("WebSite", {
    "@id": `${origin}/#website`,
    name: "Medbl",
    alternateName: ["መድብል", "Medbl", "medbl.et"],
    url: `${origin}/`,
    inLanguage: LANGUAGE,
    publisher: { "@id": `${origin}/#organization` },
  });
}

export function poemLd(poem: {
  origin: string;
  url: string;
  title: string;
  body: string;
  /** Null for folk poetry: nobody known wrote it, and Medbl did not either. */
  author: { name: string; url: string } | null;
  publishedAt: string;
  updatedAt: string;
  keywords: string[];
  image?: string;
}): JsonLd {
  return thing("CreativeWork", {
    "@id": `${poem.url}#poem`,
    name: poem.title,
    genre: "poetry",
    text: poem.body,
    author: poem.author
      ? { "@type": "Person", "@id": `${poem.author.url}#person`, name: poem.author.name, url: poem.author.url }
      : undefined,
    inLanguage: LANGUAGE,
    datePublished: poem.publishedAt,
    dateModified: poem.updatedAt,
    url: poem.url,
    mainEntityOfPage: poem.url,
    image: poem.image,
    isPartOf: { "@type": "Collection", name: "መድብል", url: `${poem.origin}/` },
    keywords: poem.keywords.length ? poem.keywords.join(", ") : undefined,
  });
}

export function personLd(poet: {
  url: string;
  name: string;
  alternateName?: string | null;
  description?: string | null;
  birthYear?: number | null;
}): JsonLd {
  return thing("Person", {
    "@id": `${poet.url}#person`,
    name: poet.name,
    alternateName: poet.alternateName,
    url: poet.url,
    description: poet.description,
    birthDate: poet.birthYear ? String(poet.birthYear) : undefined,
  });
}

export function collectionLd(page: {
  url: string;
  name: string;
  description?: string;
  items: { name: string; url: string }[];
  about?: string;
}): JsonLd {
  return thing("CollectionPage", {
    url: page.url,
    name: page.name,
    description: page.description,
    inLanguage: LANGUAGE,
    about: page.about ? { "@id": page.about } : undefined,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.items.length,
      itemListElement: page.items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    },
  });
}

export function breadcrumbLd(items: { name: string; url: string }[]): JsonLd {
  return thing("BreadcrumbList", {
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  });
}

export function articleLd(article: {
  origin: string;
  url: string;
  title: string;
  description: string;
}): JsonLd {
  return thing("Article", {
    headline: article.title,
    description: article.description,
    url: article.url,
    mainEntityOfPage: article.url,
    inLanguage: LANGUAGE,
    publisher: { "@id": `${article.origin}/#organization` },
  });
}
