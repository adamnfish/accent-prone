# Adding an accent

1. Copy an existing folder in `packs/` and rename it, for example `packs/liverpool/`. The `id` in `pack.yaml` must match the folder name.
2. Edit `pack.yaml`. `src/packs/schema.ts` defines every field.
3. Accents are listed by name within each region. Set `order` to a low number to move one up, as RP does.
4. Run `npm test`. Errors name the file and field to fix.

## Vowels

Every pack describes the same 27 keyword groups. That's what lets the site calculate the shift between any two accents.

| Field | Meaning |
|---|---|
| `ipa` | Broad transcription, shown in guides |
| `narrow` | Optional, more precise transcription. Drives the chart and the shifts, so use it when the everyday symbol hides a real difference |
| `respell` | Simple spelling. One spelling can't stand for two sounds within a pack |
| `shape` | What to do with the tongue, jaw and lips |
| `examples` | At least three words. Put the group's keyword first |
| `variants` | Optional. A different vowel `before` `nasal`, `l`, `g`, `voiceless`, `vowel` or `open` sounds (`open` covers "my", "fire" and "five"), or when `spelt` with certain letters, such as `[ai, ay]`. List any words that don't follow the pattern under `except` |

## Rules

Switches under `rules`, all off unless you set them:

| Rule | Effect |
|---|---|
| `pronouncedR` | Says R in "car". The vowel's `ipa` must include it, as in `ɑɹ` |
| `americanWords` | "what" rhymes with "cut"; "hurry", "orange" and "marry" take their American vowels; "ballet" and "cafe" take American stress |
| `yodDropping` | "new" without a Y sound |
| `weakVowelMerger` | "wanted" ends in "uhd" |
| `tFlapping` | "water" with a tapped T |
| `glottalT` | `none`, `final` ("late") or `widespread` (also "water" and "outside") |
| `softStops` | K in "back" rasps and T in "right" hisses |
| `hardNG` | "long" ends in a real G, and "singer" rhymes with "finger" |
| `hDropping`, `gDropping`, `thFronting`, `lVocalisation` | "'ouse", "goin'", "fink", "miwk" |

Use `exceptions` to move single words to another group, such as `half: PALM` in Leeds. Forms such as "halves" and "half's" follow automatically, here and in a variant's `except`. Use a sentence's `overrides` for anything the rules can't produce.

## Limits of the lexicon

`scripts/build-lexicon.ts` records which vowel group each word belongs to, by comparing a British dictionary (Britfone) with an American one (CMUdict). Packs then say how each group sounds. Know these limits before you start:

- **English only.** Another language would need its own dictionaries and vowel groups.
- **It only knows distinctions that British or American English makes.** Many Scottish speakers use different vowels in "fern", "fir" and "fur", but all three are NURSE here. If the spelling shows the difference, use a `spelt` variant, as the Scottish pack does. `exceptions` can only move a word to another existing group.
- **NORTH and FORCE are split by spelling, not by evidence.** Neither dictionary tells them apart. Check them if your accent does.
- **Words only in CMUdict are guesses.** It can't separate groups such as BATH and TRAP, so `VowelGuesser` goes by similar words that are in both dictionaries. The site marks the less certain ones "check".
- **There are two stress patterns, British and American.** `americanWords` picks which. An accent with its own pattern needs a sentence `override`.
- **Some British words still follow American sounds.** This happens when the dictionaries disagree on the number of syllables ("laboratory"), when Britfone lacks the word, or where we don't trust its stress (`DOUBTFUL_STRESS` in the script).
- **Most consonants come from CMUdict.** Correct a single word in `CONSONANT_FIXES`. Use a rule or an override where your accent differs.
- **One pronunciation per word.** "Read" and "live" are flagged, not worked out from context.

## Audio

Add MP3 files to the pack's `audio/` folder. Play buttons appear for whichever clips exist:

- `anchor.mp3`
- `vowel-GOAT.mp3`, one for each group
- `<sentence id>.mp3`

## Status

Leave `status: draft` until a native speaker has checked the pack, then change it to `reviewed`. Every draft's page says it comes from published descriptions. If you have particular doubts about an accent, add `draftLabel: true` to show "Draft" beside its name too.

## Which accent next?

See [next-steps.md](next-steps.md#which-accents-next).
