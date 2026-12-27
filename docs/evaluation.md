# Evaluation

## Checked automatically

`npm run check`, and GitHub Actions on every push:

- Every pack is complete, and its example words and sentences really contain the vowels it says they do
- Vowel groups, connected speech and accent rules, against fixed expected transcriptions
- The main journeys, at desktop and phone sizes, plus one using only a keyboard
- Accessibility (axe), sideways scrolling and console errors on every page
- After each deploy, the main journeys again on the live site

## Not checked

- **Whether the accents are right.** Packs were drafted from published descriptions, mostly Wikipedia, and checked by reading the transcriptions, not by listening to speakers. A native speaker or dialect coach should review each pack.
- **The mouth-position and melody tips.** These are the least certain part. Outside the Valleys, most of the melody tips come from general knowledge of the accent, not from a source listed on the page.
- **Whether the exercises help.** That needs an actor to try them.
- **Screen readers.** The automated accessibility checks don't replace trying one.

## Known limits

- Most dictionary words, though few common ones, appear only in the American source. Their British vowels are guessed from similar words in both dictionaries. Tested on words it hadn't seen, this got 95% of vowels right, up from 88% with the hand-written rules it replaced. The less certain guesses, about 15% of all words, are marked "check" in custom scripts. About 3% of vowels were wrong without being marked.
- Words with two pronunciations ("read", "live") are flagged, not worked out from context.
- British stress is used where Britfone has it. See "Limits of the lexicon" in [adding-an-accent.md](adding-an-accent.md) for the gaps.
- Chart positions come from phonetic symbols, not recordings.
- Some British words follow American consonants. We've corrected the ones we noticed, such as "houses" and "erase", in `CONSONANT_FIXES`.
- Numbers in custom scripts are read one way: "1945" as a year, "105" as "one hundred and five". American speakers often leave out the "and".
- Several packs list words that break a pattern: "holy" and "slowly" in East London and Australian, "important" in the Valleys and Scottish, and "cost" and "boss" in Southern US. The lists cover common words we noticed, so rarer ones will be wrong.
- Rules that go by spelling can go wrong in names and in words with unusual spellings.
- Each guide shows one version of an accent. Features that come and go, such as dropped H, swallowed T and "in" for "ing", are always on or always off.
- Every pack is a draft and needs reviewing. The "Draft" label marks only Bristol, which has the weakest evidence: its source covers the West Country as a whole, and two of its most common vowels are uncertain.

## Review rounds

**Round 1**
- Chart labels were phonetic symbols only. Added keywords, and separated labels that collided.
- "What to work on first" led with rare vowels. It now leads with each accent's signature vowels and merges identical moves.
- Leeds had a short vowel in "half" and "can't". Packs can now move single words between groups.

**Round 2**
- British to American shifts said "make it shorter" because American transcriptions omit length marks. Length is now compared only when both accents mark it.
- RP and Leeds used different symbols for the same "dress" vowel, which showed up as a false shift.
- The anchor line had no pronunciation guide.

**Round 3**
- "Strut" was drawn at the back of the mouth but described as central. The chart now agrees with the text.
- Removed jargon capitals ("the same as LOT") from the mouth-shape notes.

## Liverpool

- Added softened K and T, and the hard G in "long", as rules any pack can use.
- K and T after a silent R ("work", "shirt") were treated as if they didn't follow a vowel. This also affected the final T in Leeds.
- Least certain: the "cure" vowel, the mouth-position cues, and how often T softens. The guides soften it everywhere the rule allows, but real speakers vary.

## South Wales Valleys

- Most vowels and the melody come from Walters (2006), a study of 60 Rhondda speakers. The recordings are decades old, so check the pack against younger speakers.
- About 90% of those speakers glide in "rain" and "know" but not in "late" and "home", following the spelling. The guides do the same by matching letters to vowels, which can go wrong in words with unusual spellings.
- The lexicon had "for" in FORCE and words like "important" in NORTH. The pack corrects the ones we found, but others are likely.
- H is dropped in most conversation, but the guides keep it.
- Least certain: the mouth-position cues, which don't come from the study, and how strongly to round "nurse".

## East London

- The page describes a traditional accent, so younger Londoners will sound different. Every H is dropped and every possible T is swallowed, which is stronger than most real speech.
- "Old" and "goal" have their own vowel before L. Words where a syllable starts with the L ("holy", "slowly") are listed as exceptions, and rarer ones may be missing.
- "Feel" and "fill", or "fool" and "full", can sound alike. The page says so, but the guides keep them apart.
- Least certain: how strongly to glide "fleece" and "goose", and whether "mouth" should be completely flat.

## Australian

- "Dance" and "chance" have the short vowel and "bath" and "can't" the long one. This varies by region and by word, most of all in Adelaide.
- "Bad", "man" and "bag" are stretched, but the guides don't show it because our dictionary can't separate them from words like "family".
- Least certain: how far to lower the final "uh" in "letter", and how often to tap T.

## Southern US

- Southern accents vary by region, age and community. The page describes a modern, inland accent that pronounces R, and says so.
- "Pen" sounds like "pin" and "ride" loses its glide, while "right" keeps it. Both come from rules that look at the next sound.
- The dictionary puts some words like "cost" and "boss" with "lot". The pack moves the common ones to "cloth", but others are likely.
- Least certain: how much to stretch short vowels. The guides use plain symbols and leave the drawl to the notes.

## Birmingham

- "Cup" varies between the vowel of "put" and something close to RP. The guides write it like "put", and the chart shows a point in between.
- H is often dropped, but the guides keep it.
- The vowels vary a lot between speakers, and the source gives several versions of most of them. The pack takes a middle course.
- Least certain: the melody tips, which have no source, and which words have a long "bath" vowel.

## Scottish (Edinburgh)

- "Fern", "fir" and "fur" have different vowels. The pack works out which from the spelling, so names and unusual spellings can go wrong.
- "Five" and "nice" have different vowels, which depends on the next sound.
- The dictionary doesn't record "wh" or the sound in "loch", so the guides leave them out and the notes describe them.
- Least certain: the final vowel of "happy", and how many younger speakers still separate "fir" and "fur".

## Bristol

- The page mentions the "Bristol L" but the guides don't add it, because it's rare and easily becomes a joke.
- Published descriptions cover the West Country as a whole more than Bristol, so check this pack against local speakers.
- Least certain: the "goat" and "mouth" vowels, and how much longer "bath" is than "trap".

## Manchester

- "Happy" ends in an open vowel, except before another vowel ("area").
- Some speakers keep "war" and "wore" apart. The guides don't, but the page mentions it.
- Least certain: how open to make the ends of "happy" and "letter", which varies a lot between speakers.

## Newcastle

- The page describes a present-day accent. Dialect forms such as "toon" and "waak" are mentioned but not used in the guides.
- P, T and K close the throat and the mouth together. The guides can't show that, so the notes describe it.
- "Five" and "nice" have different vowels, which depends on the next sound.
- The advice to keep H and the melody tips aren't from the listed sources.
- Least certain: "nurse", "face" and "goat", which each vary with age and gender.

## Stress

- About 200 words now have separate British and American stress ("ballet", "cafe", "resource"). Words both countries say both ways, such as "import", are not split.
- About 40 of Britfone's stress patterns looked wrong when read through by hand, so they are ignored. That was a judgement call, not checked against another dictionary.
- Comparing the lexicon before and after also exposed words that had borrowed a vowel from an unrelated one ("themed" from "them"), and stressed words with an "uh" vowel ("that's"). Both are fixed and tested.
