# SEO audit after the change

Taken on 27 December 2026 with the same script and kind of test data as
[seo-audit-before.md](seo-audit-before.md). Addresses start with
`http://localhost:3105` only because the test ran on a local computer.

| Page | URL | Status | Title | Description | Canonical | h1 | lang | Robots | JSON-LD | Main text in HTML | TTFB first / warm (ms) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Landing | `/` | 200 | መድብል — የአማርኛ ግጥም መድብል \| አማርኛ ግጥሞች ከገጣሚዎቻቸው ጋር | መድብል የአማርኛ ግጥሞችን ከገጣሚዎቻቸው ጋር የሚያሰባስብ የሥነ ጽሑፍ መድረክ ነው። ግጥምና ቅኔ ያንብቡ፣ በስንኝ ይፈልጉ፣ የራስዎን ያጋሩ። Medbl — Amharic poetry collection. | http://localhost:3105 | 1 | am | index | Organization, WebSite | yes | 91 / 6 |
| Home | `/home` | 200 | አማርኛ ግጥሞች — አዳዲስ እና ተወዳጅ ግጥሞች \| መድብል | አዳዲስ እና በጣም የተወደዱ አማርኛ ግጥሞችን ያንብቡ፤ በስንኝ፣ በርዕስ፣ በመደብ ወይም በገጣሚ ስም ይፈልጉ። መድብል (Medbl) የአማርኛ ግጥም እና የገጣሚዎች መድረክ። | http://localhost:3105/home | 1 | am | index | Organization, WebSite | yes | 9 / 7 |
| Poems list | `/poems` | 200 | አማርኛ ግጥሞች — ሁሉም ግጥሞች \| መድብል | በመድብል የታተሙ ሁሉም የአማርኛ ግጥሞች፣ ከአዲሱ ጀምሮ። እያንዳንዱን ግጥም ከገጣሚው ስም ጋር በሙሉ ያንብቡ፣ በመደብ ይለዩ ወይም በስንኝ ይፈልጉ። | http://localhost:3105/poems | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 19 / 18 |
| Poems page 2 | `/poems?page=2` | 200 | አማርኛ ግጥሞች — ሁሉም ግጥሞች — ገጽ 2 \| መድብል | በመድብል የታተሙ ሁሉም የአማርኛ ግጥሞች (ገጽ 2)፣ ከአዲሱ ጀምሮ። እያንዳንዱን ግጥም ከገጣሚው ስም ጋር በሙሉ ያንብቡ፣ በመደብ ይለዩ ወይም በስንኝ ይፈልጉ። | http://localhost:3105/poems?page=2 | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 18 / 17 |
| Poem | `/poems/206/የጸሐይ-መውጫ` | 200 | የጸሐይ መውጫ — ሐይሉ ሙከራ \| መድብል | ሠላም ለምድራችን ይሁን፣ ዝናብም ይዝነብላት አበባዋ ይፍካ፣ ወንዟም በደስታ ይሙላት ኃይለኛው ንፋስ አልፎ ሲነጋጋ ሰማዩ ዓይኖቼ በተስፋ ጎህ ሲቀድ ያያሉ — ሐይሉ ሙከራ · ግጥም በመድብል | http://localhost:3105/poems/206/የጸሐይ-መውጫ | 1 | am | index | Organization, WebSite, CreativeWork, BreadcrumbList | yes | 6 / 6 |
| Poem, old address | `/poems/00000000-0000-4000-b000-000000000001` | 308 → /poems/206/የጸሐይ-መውጫ | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | index | Organization, WebSite | — | 22 / 4 |
| Poem, number only | `/poems/206` | 308 → /poems/206/የጸሐይ-መውጫ | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | index | Organization, WebSite | — | 16 / 4 |
| Poem, wrong slug | `/poems/206/nope` | 308 → /poems/206/የጸሐይ-መውጫ | — | — | — | 0 | am | index | Organization, WebSite | — | 18 / 5 |
| Untitled poem | `/poems/207/በተራራው-ጫፍ-ላይ-ብቻዬን-ቆሜ-ሳለሁ` | 200 | በተራራው ጫፍ ላይ ብቻዬን ቆሜ ሳለሁ — ሐይሉ ሙከራ \| መድብል | በተራራው ጫፍ ላይ ብቻዬን ቆሜ ሳለሁ የሩቅ መንደር ጭስ ወደ ሰማይ አየሁ — ሐይሉ ሙከራ · ግጥም በመድብል። ሙሉውን ግጥም እና ሌሎች የአማርኛ ግጥሞችን በመድብል ላይ በነፃ ማንበብ ይችላሉ። | http://localhost:3105/poems/207/በተራራው-ጫፍ-ላይ-ብቻዬን-ቆሜ-ሳለሁ | 1 | am | index | Organization, WebSite, CreativeWork, BreadcrumbList | yes | 6 / 6 |
| Copy of a poem | `/poems/209/የፀሀይ-መውጫ-ቅጂ` | 200 | የፀሀይ መውጫ (ቅጂ) — ሐይሉ ሙከራ \| መድብል | ሰላም ለምድራችን ይሁን ዝናብም ይዝነብላት አበባዋ ይፍካ ወንዟም በደስታ ይሙላት — ሐይሉ ሙከራ · ግጥም በመድብል | http://localhost:3105/poems/206/የጸሐይ-መውጫ | 1 | am | index | Organization, WebSite, CreativeWork, BreadcrumbList | yes | 6 / 6 |
| Poet | `/poets/hailu-mukera` | 200 | ሐይሉ ሙከራ ግጥሞች — የህይወት ታሪክ እና ስራዎች \| መድብል | ለሙከራ የተፈጠረ ገጣሚ። በእውነት የለም። በመድብል የአማርኛ ግጥሞችን ከገጣሚዎቻቸው ጋር በነፃ ያንብቡ፣ በስንኝ ይፈልጉ እና ለወዳጆችዎ ያካፍሉ፤ ይሳተፉ። | http://localhost:3105/poets/hailu-mukera | 1 | am | index | Organization, WebSite, Person, CollectionPage, BreadcrumbList | yes | 5 / 5 |
| Poet, old address | `/poets/00000000-0000-4000-9000-0000000000f1` | 308 → /poets/hailu-mukera | — | — | — | 0 | am | index | Organization, WebSite | — | 26 / 5 |
| Poets list | `/poets` | 200 | የአማርኛ ገጣሚዎች እና ግጥሞቻቸው \| መድብል | የኢትዮጵያ ገጣሚዎች ዝርዝር በመድብል፦ የእያንዳንዱን ገጣሚ የህይወት ታሪክ እና የአማርኛ ግጥሞች በአንድ ገጽ ያንብቡ። | http://localhost:3105/poets | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 28 / 21 |
| Categories | `/categories` | 200 | አማርኛ ግጥሞች በመደብ \| መድብል | የአማርኛ ግጥሞችን በመደብ ያስሱ፦ ፍቅር፣ ባህል፣ ተፈጥሮ፣ መንፈሳዊነት፣ ህብረተሰብ፣ ታሪክ እና ሌሎችም። እያንዳንዱ ግጥም ከገጣሚው ጋር በመድብል። | http://localhost:3105/categories | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 4 / 4 |
| Category | `/categories/love` | 200 | ፍቅር ግጥሞች \| መድብል | 7 አማርኛ ግጥሞች በ«ፍቅር» መደብ፦ «የፍቅር ግጥም 38»፣ «የፍቅር ግጥም 59» እና «የፍቅር ግጥም 10»። በመድብል ያንብቡ። | http://localhost:3105/categories/love | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 15 / 22 |
| Category, old address | `/poems?category=love` | 200 | አማርኛ ግጥሞች — ሁሉም ግጥሞች \| መድብል | በመድብል የታተሙ ሁሉም የአማርኛ ግጥሞች፣ ከአዲሱ ጀምሮ። እያንዳንዱን ግጥም ከገጣሚው ስም ጋር በሙሉ ያንብቡ፣ በመደብ ይለዩ ወይም በስንኝ ይፈልጉ። | http://localhost:3105/poems | 1 | am | noindex, follow | Organization, WebSite, BreadcrumbList | — | 16 / 16 |
| Index | `/browse` | 200 | የአማርኛ ግጥሞች እና የገጣሚዎች ማውጫ \| መድብል | አማርኛ ግጥሞችን እና ገጣሚዎችን በመጀመሪያ ፊደላቸው ያግኙ፤ አዳዲስ፣ በዚህ ወር በብዛት የተነበቡ እና በጣም የተወደዱ ግጥሞችን በመድብል ያንብቡ። | http://localhost:3105/browse | 1 | am | index | Organization, WebSite, BreadcrumbList | yes | 5 / 4 |
| Poems by letter | `/browse/poems/የ` | 200 | በ«የ» የሚጀምሩ አማርኛ ግጥሞች \| መድብል | በ«የ» የሚጀምሩ አማርኛ ግጥሞች፦ 48 ግጥሞች በፊደል ተራ፣ እያንዳንዱ ከገጣሚው ስም እና ከሙሉ ጽሑፉ ጋር በመድብል። | http://localhost:3105/browse/poems/የ | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 37 / 34 |
| Poets by letter | `/browse/poets/ገ` | 200 | በ«ገ» የሚጀምሩ ገጣሚዎች \| መድብል | በ«ገ» የሚጀምሩ ገጣሚዎች፦ 8 የአማርኛ ገጣሚዎች በፊደል ተራ፣ ከግጥሞቻቸው እና ከህይወት ታሪካቸው ጋር በመድብል። | http://localhost:3105/browse/poets/ገ | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 16 / 15 |
| Most viewed | `/browse/most-viewed` | 200 | በዚህ ወር በብዛት የተነበቡ አማርኛ ግጥሞች \| መድብል | ባለፉት 30 ቀናት አንባቢያን በመድብል ላይ በብዛት የከፈቷቸው የአማርኛ ግጥሞች፤ እያንዳንዱ ከገጣሚው ስም እና ከሙሉ ጽሑፉ ጋር። | http://localhost:3105/browse/most-viewed | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 20 / 22 |
| Most loved | `/browse/most-loved` | 200 | በጣም የተወደዱ አማርኛ ግጥሞች \| መድብል | በመድብል አንባቢያን በብዛት የተወደዱ የአማርኛ ግጥሞች፤ እያንዳንዱ ከገጣሚው ስም እና ከሙሉ ጽሑፉ ጋር። በመድብል የአማርኛ ግጥሞችን ከገጣሚዎቻቸው ጋር በነፃ ያንብቡ፣ በስንኝ ይፈልጉ እና ለወዳጆችዎ ያካፍሉ፤ ይሳተፉ። | http://localhost:3105/browse/most-loved | 1 | am | index | Organization, WebSite, CollectionPage, BreadcrumbList | yes | 17 / 17 |
| Draft article | `/learn/qine` | 200 | ቅኔ ምንድን ነው? \| መድብል | ቅኔ ምን ማለት ነው? ሰም፣ ወርቅ እና ኅብር ምንድን ናቸው? ከግዕዝ ቅኔ እስከ አማርኛ ግጥም ያለውን ግንኙነት በቀላል አማርኛ የሚያብራራ መግቢያ። | http://localhost:3105/learn/qine | 1 | am | noindex, follow | Organization, WebSite, BreadcrumbList | yes | 25 / 4 |
| Search | `/search?q=ሰላም ለምድራችን ይሁን ዝናብም ይዝነብላት` | 200 | የአማርኛ ግጥም ፍለጋ \| መድብል | የሚያስታውሱትን ስንኝ፣ የግጥም ርዕስ ወይም የገጣሚ ስም በመጻፍ የአማርኛ ግጥሞችን በመድብል ይፈልጉ። በመድብል የአማርኛ ግጥሞችን ከገጣሚዎቻቸው ጋር በነፃ ያንብቡ፣ በስንኝ ይፈልጉ እና ለወዳጆችዎ ያካፍሉ፤ ይሳተፉ። | http://localhost:3105/search | 1 | am | noindex, follow | Organization, WebSite | yes | 10 / 9 |
| Sorted list | `/poems?sort=likes_desc` | 200 | አማርኛ ግጥሞች — ሁሉም ግጥሞች \| መድብል | በመድብል የታተሙ ሁሉም የአማርኛ ግጥሞች፣ ከአዲሱ ጀምሮ። እያንዳንዱን ግጥም ከገጣሚው ስም ጋር በሙሉ ያንብቡ፣ በመደብ ይለዩ ወይም በስንኝ ይፈልጉ። | http://localhost:3105/poems | 1 | am | noindex, follow | Organization, WebSite, BreadcrumbList | yes | 16 / 16 |
| Favorites | `/favorites` | 200 | My favorites \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 9 / 9 |
| Profile | `/profile` | 200 | Your profile \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 9 / 9 |
| My submissions | `/my-submissions` | 200 | My submissions \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 8 / 9 |
| Submit | `/submit` | 200 | Submit a poem \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 9 / 8 |
| Log in | `/login` | 200 | Sign in \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 1 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 8 / 9 |
| Sign up | `/signup` | 200 | Sign up \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 1 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 9 / 9 |
| Moderation | `/moderate` | 307 → /login?error=Please log in to access moderation. | Moderation \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | — | noindex, nofollow; header: noindex, nofollow, noarchive | — | — | 15 / 11 |
| Terms | `/terms` | 200 | የአገልግሎት ውሎች \| መድብል | መድብልን ሲጠቀሙ እና የአማርኛ ግጥሞችን ሲያስገቡ የሚመለከቱዎት የአገልግሎት ውሎች፣ የቅጂ መብት እና የግጥም ግምገማ ደንቦች። | http://localhost:3105/terms | 1 | am | index | Organization, WebSite | — | 4 / 4 |
| Privacy | `/privacy` | 200 | የግላዊነት መመሪያ \| መድብል | መድብል ምን መረጃ እንደሚሰበስብ፣ ለምን እንደሚጠቀምበት እና መረጃዎን እንዴት ማግኘት ወይም ማስሰረዝ እንደሚችሉ የሚገልጽ የግላዊነት መመሪያ። | http://localhost:3105/privacy | 1 | am | index | Organization, WebSite | — | 4 / 4 |
| Saved | `/saved` | 200 | Saved poems \| Medbl | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 1 | am | noindex, nofollow; header: noindex, nofollow, noarchive | Organization, WebSite | — | 4 / 4 |
| Unknown page | `/nope` | 404 | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | — | noindex | — | — | 9 / 9 |
| Unknown poem | `/poems/99999/x` | 404 | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex | Organization, WebSite | — | 24 / 4 |
| Unknown poem (old address) | `/poems/00000000-0000-4000-8000-000000000000` | 404 | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex | Organization, WebSite | — | 24 / 4 |
| Unknown poet | `/poets/nobody` | 404 | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | am | noindex | Organization, WebSite | — | 28 / 4 |
| Unknown category | `/categories/nothing` | 404 | Medbl — Amharic Poetry Collection | መድብል የአማርኛ ግጥሞች ስብስብ ነው። Medbl — Amharic poetry collection. | — | 0 | — | noindex | — | — | 15 / 12 |

## Reading the table

- Every public page has its own Amharic title and description, one `h1`, one
  canonical address, and structured data. Private pages are closed to search engines.
- Old, short, and wrong addresses answer 308 with the right one in a single step.
- "Copy of a poem" names the original as its canonical address, by design.
- 404 pages show their text once JavaScript runs. Search engines only use the status.
- Account pages have no `h1` for guests, who see a skeleton and then the log-in page.
  They are never indexed.

`npm run seo:audit` found no problems on 78 pages, 114 other links, and 60 share
images, and compared 48 poems letter by letter with the database.

## Lighthouse on a phone profile, after

Local production build, network and processor really slowed down (range of two runs).

| Page | Performance | LCP | CLS | Blocking time |
|---|---|---|---|---|
| Landing | 93–96 (was 87–96) | 1.9–2.0 s (was 1.9 s) | 0 (was 0.034) | 160–260 ms (was 160–440 ms) |
| Poem | 93–95 (was 81–85) | 2.2 s (was 2.5–2.6 s) | 0 | 180–230 ms (was 430–580 ms) |

The Ethiopic font shrank from 199 KB to 85 KB. Public pages are stored and served
again without a database query, which takes 3–10 ms locally.

Not measured yet: the live site. INP can only be measured with real visitors, in
Search Console → Core Web Vitals or Vercel Speed Insights.
