import { T } from "@/components/i18n/localized";

const PATH = "/browse/most-loved";

/** What the page and its loading state both show. */
export const listing = {
  path: PATH,
  name: "በጣም የተወደዱ አማርኛ ግጥሞች",
  heading: <T ns="Hubs" k="mostLoved" />,
  intro: <T ns="Hubs" k="mostLovedIntro" />,
  crumbs: [
    { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
    { name: "በጣም የተወደዱ አማርኛ ግጥሞች", href: PATH, label: <T ns="Hubs" k="mostLoved" /> },
  ],
  query: { sort: "loved" as const },
};
