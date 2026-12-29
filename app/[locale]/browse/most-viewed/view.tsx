import { T } from "@/components/i18n/localized";

const PATH = "/browse/most-viewed";

/** What the page and its loading state both show. */
export const listing = {
  path: PATH,
  name: "በዚህ ወር በብዛት የተነበቡ አማርኛ ግጥሞች",
  heading: <T ns="Hubs" k="mostViewed" />,
  intro: <T ns="Hubs" k="mostViewedIntro" />,
  crumbs: [
    { name: "ማውጫ", href: "/browse", label: <T ns="Hubs" k="index" /> },
    { name: "በዚህ ወር በብዛት የተነበቡ አማርኛ ግጥሞች", href: PATH, label: <T ns="Hubs" k="mostViewed" /> },
  ],
  query: { sort: "views_month" as const },
};
