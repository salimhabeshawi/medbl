# Amharic text normalization

Amharic has letters that sound the same, so one word is often spelled in several
ways: ሰላም and ሠላም, ፀሐይ and ጸሀይ. Search, duplicate checks, and the alphabetical
index must treat these as the same word.

`public.normalize_amharic(text)` is the only place where this is defined
(migration `20261227000000_normalize_amharic.sql`). Never copy the mapping into
TypeScript or into another function. The stored poem is never changed: only the
hidden search column holds normalized text.

## Letters that become one

All seven orders (vowels) of a letter move together.

| Written | Searched as | Example |
|---|---|---|
| ሐ ሑ ሒ ሓ ሔ ሕ ሖ | ሀ ሁ ሂ ሀ ሄ ህ ሆ | ሕይወት → ህይወት |
| ኀ ኁ ኂ ኃ ኄ ኅ ኆ | ሀ ሁ ሂ ሀ ሄ ህ ሆ | ኃይል → ሀይል |
| ሠ ሡ ሢ ሣ ሤ ሥ ሦ | ሰ ሱ ሲ ሳ ሴ ስ ሶ | ሥራ → ስራ |
| ዐ ዑ ዒ ዓ ዔ ዕ ዖ | አ ኡ ኢ አ ኤ እ ኦ | ዓለም → አለም |
| ፀ ፁ ፂ ፃ ፄ ፅ ፆ | ጸ ጹ ጺ ጻ ጼ ጽ ጾ | ፀሐይ → ጸሀይ |
| ሃ | ሀ | ሃገር → ሀገር |
| ኣ | አ | ኣበባ → አበባ |
| ሗ | ኋ | |
| ሧ | ሷ | |
| ኇ | ሇ | |

The first and fourth orders of ሀ and አ sound alike, so they become one. Other
letters keep that difference: ሰ and ሳ stay apart.

Left alone on purpose: ኸ, ኧ, and ፇ, because they are separate sounds or too rare
to merge safely.

## Everything else

1. The text is put in one Unicode form (NFC), and Latin letters in lower case.
2. These disappear without leaving a gap: gemination and tone marks, combining
   accents, apostrophes, soft hyphens, and invisible characters.
3. Punctuation becomes a space, Amharic (። ፣ ፤ ፥ ፦ ፧ ፡) and Latin alike. Runs of
   spaces and line breaks become one space.
4. "ስነ" is joined to the next word, also after በ, የ, ለ, ከ, ስለ, and እንደ, so
   "ሥነ ጽሑፍ", "ስነ-ጽሁፍ", and "ስነጽሁፍ" are the same.

`compact_amharic()` also removes the spaces, so a pasted line matches whatever its
spacing. `first_fidel()` gives the letter under which a title is listed: ሐ, ኀ, and
ሀ share one page in the index.

## Repeated poems

`word_groups()` builds on the normalized text: overlapping groups of three words, stored as
numbers in `poem_fingerprints`. After changing the normalization, fill that table and
`repeat_pairs` again, as the end of section 4 in `20270101000000_repeated_poems.sql` does.

## Near matches

`amharic_skeleton()` drops the vowels of normalized text (ሰላም and ሰለም become the same).
It only suggests near matches when nothing reads as typed, and never decides that two
spellings are equal. See `search.md`.

## Last letters

`line_endings()` takes the last letter of every normalized line, for finding rhymes at
`/browse/endings/ና`. The vowel is kept, because ና and ን do not rhyme. A trigger
stores the result in `poem_line_endings` whenever a poem's text changes.

## Changing the mapping

Write a new migration that replaces the function and refreshes the stored search
text and the line endings of every poem, and of every poet and category. Then add the case to
`supabase/tests/005_verse_search.sql`.
