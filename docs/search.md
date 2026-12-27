# Search

Every search box uses the same search: the header, the home, poems, and poets pages,
the poet field in the submission form, and `/search`.

```
search box -> useSuggestions() -> GET /api/suggest -> lib/public/search.ts
/search ------------------------------------------> lib/public/search.ts
   -> search_poems(), search_directory(), search_poets()   (Postgres)
```

## How a poem is found

`search_poems()` goes from exact to approximate and stops once it has an answer:

1. **As typed:** the title, the beginning of a title, words in a title, then a phrase
   anywhere in the poem, whatever its spelling or spacing.
2. **Looser:** some of the pasted lines, a poet's name, or all the words in any order.
   A word counts most in the title, then the poet, the tags and category, and the body.
3. **Near matches**, only when nothing reads as typed: a title with a mistake, a
   misspelled poet, all the words but one, then similar text.

Two spellings are *equal* only through `normalize_amharic()`
(`amharic-normalization.md`). `amharic_skeleton()` drops the vowels and is only for
near matches: most typing mistakes in Amharic are a wrong vowel.

`search_poets()` accepts names in either script and any order. `near_names()` compares
all names in one query; calling a function per name was twenty times slower.

## Rules

- Every index used for searching has `fastupdate = off`. By default Postgres puts new
  entries in an unsorted queue that every search must read: right after
  loading 10,000 poems, searches took 2 seconds instead of 30 milliseconds.
- Every limited list inside the search is ordered by a unique column. Otherwise pages
  repeat or lose poems.
- The total stops at 1,000 (`MAX_RESULTS`), which is 50 pages.
- Results carry the first 400 characters of a poem, not all of it.
- The rate-limit check runs next to the search, not before it. A refused caller is
  remembered, so they cost no more queries until the wait is over.
- Searches are never stored on the server: anyone could fill the cache. The browser
  keeps recent answers for a minute.
- A new kind of mistake or match needs a case in `supabase/tests/006_search_quality.sql`.
