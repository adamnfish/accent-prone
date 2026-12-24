# Adding an accent

1. Copy an existing folder in `packs/` and rename it, for example `packs/liverpool/`. The `id` in `pack.yaml` must match the folder name.
2. Edit `pack.yaml`. `src/packs/schema.ts` defines every field.
3. Run `npm test`. Errors name the file and field to fix.

## Vowels

Every pack describes the same 27 keyword groups. That's what lets the site calculate the shift between any two accents.

| Field | Meaning |
|---|---|
| `ipa` | Broad transcription, shown in guides |
| `narrow` | Optional, more precise transcription. Drives the chart and the shifts, so use it when the everyday symbol hides a real difference |
| `respell` | Simple spelling. One spelling can't stand for two sounds within a pack |
| `shape` | What to do with the tongue, jaw and lips |
| `examples` | At least three words. Put the group's keyword first |
| `variants` | Optional. A different vowel before `nasal`, `l`, `g` or `voiceless` sounds |

## Rules

Switches under `rules`, all off unless you set them:

| Rule | Effect |
|---|---|
| `pronouncedR` | Says R in "car". The vowel's `ipa` must include it, as in `ɑɹ` |
| `americanWords` | "what" rhymes with "cut"; "hurry", "orange" and "marry" take their American vowels |
| `yodDropping` | "new" without a Y sound |
| `weakVowelMerger` | "wanted" ends in "uhd" |
| `tFlapping` | "water" with a tapped T |
| `glottalT` | `none`, `final` ("late") or `widespread` (also "water") |
| `softStops` | K in "back" rasps and T in "right" hisses |
| `hardNG` | "long" ends in a real G |
| `hDropping`, `gDropping`, `thFronting`, `lVocalisation` | "'ouse", "goin'", "fink", "miwk" |

Use `exceptions` to move single words to another group, such as `half: PALM` in Leeds. Use a sentence's `overrides` for anything the rules can't produce.

## Audio

Add MP3 files to the pack's `audio/` folder. Play buttons appear for whichever clips exist:

- `anchor.mp3`
- `vowel-GOAT.mp3`, one for each group
- `<sentence id>.mp3`

## Status

Leave `status: draft` until a native speaker has checked the pack, then change it to `reviewed`.

## Still to add

London, East London, Manchester, Birmingham, New York, Seattle, Washington DC (which variety is undecided) and Melbourne.
