# Being found: a guide for the owner

What to do outside the code, in order. No technical knowledge is needed, except
where a step says "Vercel".

## 1. Choose one address (before the new version goes live)

**Done on 2026-12-31.** Kept here in case the domain has to be set up again.

Search engines must see one site, not two. The site calls itself
`https://medbl.et`, so `www.medbl.et` has to forward there:

1. Supabase → Authentication → URL Configuration: the Site URL is
   `https://medbl.et`, and both `https://medbl.et/**` and `https://www.medbl.et/**`
   are allowed redirects. Do this first, or signing in with Google can fail.
2. Vercel → Project → Settings → Environment Variables: `NEXT_PUBLIC_SITE_URL` is
   `https://medbl.et` in Production.
3. Vercel → Settings → Domains: edit `medbl.et` so that it is connected to
   Production and redirects nowhere. Then edit `www.medbl.et` and
   `medbl.vercel.app` to redirect to `medbl.et` with status **308**.
4. Open `https://www.medbl.et/poems`. The address must change to
   `https://medbl.et/poems`, once, and the page must load.
5. Optional second lock: set `CANONICAL_HOST_REDIRECT=1` in Production and deploy.
   Never set it before step 3, or the two redirects send visitors in circles.

**What people will notice:** a browser treats the two addresses as different sites.
Everyone signs in again once. People who installed the app from `www.medbl.et`
should install it again, and **poems saved for offline reading in the old app do not
move over**. Announce this on Telegram first. The fewer installs there are, the
better the moment, so do it soon.

## 2. Google Search Console

1. Go to <https://search.google.com/search-console> and add a property of type
   **Domain**, with `medbl.et`. It covers every address of the site.
2. Google shows a text that starts with `google-site-verification=`. Add it where the
   domain's DNS is managed, as a record of type **TXT** with the name `@`. Wait up to
   an hour and press Verify.
   - If you cannot change DNS, add an "URL prefix" property instead, choose "HTML
     tag", and put only the code inside `content="…"` in the Vercel variable
     `NEXT_PUBLIC_GSC_VERIFICATION`. Deploy, then verify.
3. Sitemaps → enter `sitemap.xml` → Submit. One entry is enough: it leads to all the
   others.
4. Paste these addresses into the bar at the top, one at a time, and press
   **Request indexing**: the landing page, `/poems`, `/poets`, and your ten best
   poems. There is a daily limit of about ten.

### Every week, ten minutes

- **Performance → Queries**: what people typed. If a poem appears between positions 5
  and 20, share it and link to it: it is close.
- **Performance → Pages**: poems with many impressions and few clicks. Their opening
  lines may need a correction.
- **Indexing → Pages**: the number indexed should grow. "Alternate page with proper
  canonical tag", "Page with redirect", and "Excluded by noindex" are normal. Look
  into "Not found (404)" and "Duplicate without user-selected canonical".
- "Blocked by robots.txt" is expected for `/submit`, `/profile`, and `/moderate`.

## 3. Bing, and what builds on it

1. <https://www.bing.com/webmasters> → Import from Google Search Console. The sitemap
   comes along. DuckDuckGo and some AI assistants use Bing's index.
2. IndexNow tells Bing and Yandex about a poem the moment it is published:
   - Make a key: any 32 letters and digits from a–f and 0–9.
   - Set it in Vercel as `NEXT_PUBLIC_INDEXNOW_KEY` (Production) and deploy. It is not
     a secret.
   - Open `https://medbl.et/<key>.txt`: it must show the key. Nothing else is needed.
     Only published pages are announced, never waiting or rejected submissions.
3. Yandex Webmaster is optional: the same steps, few Amharic readers.

## 4. Check how links look

- Facebook: <https://developers.facebook.com/tools/debug/> → paste a poem's address →
  "Scrape Again" after a correction.
- Telegram: send the link to **@WebpageBot** to refresh its preview.

## 5. What matters more than code

Search engines rank sites that people mention. In order of effect:

1. **More poems, complete and correct.** Each is one more page that answers a search.
   Poems that are nowhere else online are worth the most.
2. **Telegram channel:** one poem a day, two lines and the link. Always the link,
   never only a picture.
3. **Poets share their own page.** After approving a poet's first poem, send them the
   address of their page and ask them to put it in their profiles.
4. **Facebook page**, and literature groups where sharing is welcome.
5. **Schools, reading clubs, radio, and newspapers:** a link from them counts for far
   more than a hundred from unknown sites.
6. **Category introductions and the five articles** in
   [seo-content-todo.md](seo-content-todo.md).
7. Wikipedia or Wikidata only when independent sources write about Medbl or the poet.

Never buy links, join link exchanges, or copy poems in bulk from other sites. Google
penalizes the first two, and the third is a copyright problem.

## 6. What to expect

| When | Realistic | Not yet |
|---|---|---|
| 30 days | The site is indexed. "medbl" and "medbl.et" show it first. Some exact lines of poems that exist nowhere else find it. | General words |
| 60 days | "መድብል" with a second word, poets' names with "ግጥም", most unique titles, and exact lines. | "ግጥም" alone |
| 90 days | Steady clicks on poets and lines, and first positions for "ግጥም ስለ …" where the category is well filled. | "አማርኛ", "ቋንቋ" |
| 6–12 months | "የአማርኛ ግጥሞች" and "አማርኛ ግጥም" on the first page, if poems and mentions keep growing. | Certainty |

"መድብል" is an ordinary word ("collection"), so books compete for it. "አማርኛ" and
"ቋንቋ" alone are asked by people looking for a dictionary or a course, and a poetry site
will probably never lead there. Nobody can promise a position.

## 7. Checks for a developer

- `npm run seo:audit -- https://medbl.et` reads the live site as a crawler does and
  lists every broken rule. Run it after each larger change. CI runs it too.
- `npm run seo:lighthouse -- https://medbl.et` measures speed on a slow phone.
- `node scripts/seo-page-table.mjs <address> "Label::/path::text"` prints the facts of
  single pages.

## 8. English later

The site has one address per page, and its content is Amharic. That is right for
Amharic searches, but English pages cannot rank, because Google never sees them: the
interface language is stored in a cookie. Ranking for "Amharic poetry" would need
`/en/…` addresses for the landing page, the lists, and the poet pages, `hreflang`
links between the two versions, and real English text about the poets. The pages are
already built per language inside, so the addresses are the smaller part: about two to
three days of a developer's work. Writing the English texts is the larger part. It is
worth doing once the Amharic pages bring steady visits.
