# Articles waiting for review

Five Amharic articles are written but not public. Each can be opened by its
address, shows a "draft" notice, is closed to search engines (`noindex`), and is
missing from menus and the sitemap.

| Address | Title | Check especially |
|---|---|---|
| `/learn/qine` | ቅኔ ምንድን ነው? | The names of the Ge'ez qine types (ጉባኤ ቃና, ዘአምላኪየ, መወድስ, ዕጣነ ሞገር), the wax-casting explanation of ሰም እና ወርቅ, and the use of the word ኅብር. Ask someone who studied in a ቅኔ ቤት. |
| `/learn/amharic-poem-types` | የአማርኛ ግጥም ዓይነቶች | The technical words ስንኝ, ቤት, ሐረግ, አንጓ, and ምት, and the list of traditional types. |
| `/learn/amharic-literature` | ሥነ ጽሑፍ በአማርኛ | The explanation of the word ሥነ ጽሑፍ, and the sentences on Ge'ez and Amharic. |
| `/learn/what-is-medbl` | መድብል ማለት ምን ማለት ነው? | The dictionary meaning of መድብል. |
| `/learn/how-to-submit` | ግጥም እንዴት ይላካል? | That the steps still match the site, and the copyright wording. |

The articles name no dates, quotations, or people, because none could be verified.
Adding real examples, with sources, would make them much stronger. They have about
500 Amharic words each, which is as long as an English text of 700 to 800 words.

## Publishing one

1. Correct the text in `lib/content/articles.ts`.
2. Change its `draft: true` to `draft: false` and deploy. Links from `/browse`, the
   sitemap, and structured data follow on their own.
3. Ask Google to index it: see [seo-playbook.md](seo-playbook.md).

## Other Amharic texts that need a fluent reader

- Page titles and descriptions: `lib/seo/text.ts`, and `publicMetadata()` in the pages.
- The `Hubs` and `SearchPage` texts, and the duplicate-check texts under `Moderate`,
  in `messages/am.json`.
- `Landing.purposeAmharic` in `messages/am.json`.
- Category introductions: none is written yet. Moderators add them under Moderation →
  category → Edit. Two or three sentences each are enough.
