# Next steps

For whoever picks this up next. [evaluation.md](evaluation.md) says what has been checked and where each accent is weakest.

## Get the accents reviewed

This matters most. No accent has been checked by a native speaker or dialect coach.

- Ask each reviewer to read the practice sentences aloud, then go through that accent's section in [evaluation.md](evaluation.md).
- Ask about the melody and mouth-position tips in particular. They have the least evidence behind them.
- Once an accent is right, set `status: reviewed` in its pack and remove `draftLabel`.

## Try it with a student

Give the student a short script and an accent they don't know, and watch without helping.

- Can they read the simple spellings without opening the guide? Some are unusual, such as "uhee" and "aoo".
- Does the vowel chart help, or do they scroll past it?
- Do the mouth-position cues help or get in the way?
- Where do they get stuck because they can't hear the sound?
- Which accent do they need next?

## Improve the guides

- **Fix British words that follow American vowels.** "Area" and "various" get the short vowel of "dress" in British accents, because only the American dictionary has them. Look for others with a vowel before R.
- **Fix "houses".** It has an S in the middle instead of a Z, because the consonants come from the American dictionary.
- **Let students choose how casual to be.** East London drops its H in the guides, while Liverpool, Birmingham, Manchester, Bristol and the Valleys keep it and mention dropping it in the notes. One setting for H, "in" for "ing" and swallowed Ts would treat them all alike.
- **Add rules for sounds that only the notes describe:** "Tuesday" as "Choosday", the breathy "wh" in "which", the end of "loch", Newcastle's tight P, T and K, and the Bristol L.
- **Handle endings such as "tied".** It should keep the vowel of "tie" in the Scottish and Newcastle guides, but the rules can't see that "-ed" was added.
- **Speed up crowded vowel charts.** The busiest comparisons, such as East London to Scottish, took over half a second to lay out on a Raspberry Pi. Check them on an older phone.

## Which accents next?

If the student needs a particular accent, start there.

### Should fit the current design

- **New Zealand:** close to Australian, with a very different "kit" vowel. It needs a new region, or the Australia section renamed.
- **General American** would sound close to California, so it's less useful as a target. It could be a valuable *starting* accent for American students.
- **Glasgow:** could build on the Edinburgh pack, with more swallowed Ts and a different melody.

### Need bigger changes first

**New York**
- Traditional speakers keep "marry", "merry" and "Mary" apart, and say "orange" with the vowel of "lot". The `americanWords` rule merges the first three and moves "orange" to "north". It would need splitting into separate rules, without changing California or Southern US.
- "Bad" and "bat" have different vowels, and so do "gas" and "gap". The choice depends on the next sound, the type of word and some one-off exceptions, so a pack's `variants` can't describe it yet.
- R after a vowel comes and goes. The rules only allow always or never.

**Boston**
- It has the same "marry" and "orange" problem as New York.
- "Car" loses its R while the words stay American. Those two rules can be set separately, but no pack has combined them, so expect surprises.

**Irish accents (Dublin or Belfast)**
- The "th" in "think" and "this" is often made as a T or D against the teeth. That needs a new consonant rule, with its own symbols and simple spellings.
- In Dublin, the T in "right" often turns into a soft hiss. `softStops` does something similar for Liverpool, but it changes K too.
- In Belfast, vowel length depends on the next sound, and "face" changes from word to word.
- Dublin needs a new region in the schema and on the home page.

**Multicultural London English**
- It replaces some "th" sounds with T and D, but only in certain positions, so it needs the same new rule as the Irish accents.

## Audio

Probably the most useful feature to add. We'd prefer generated audio to recordings.

- **Amazon Polly** accepts phonetic input, but its British sounds don't include `eː`, `oː` or `a`, which Leeds needs. Its neural voices can't control pitch, which rules out teaching melody. It may suit RP and California.
- **For any other service,** check that it has convincing regional voices, accepts phonetic input, and allows clips to be published. Have someone who knows the accent listen to samples before committing.
- **IDEA** holds exclusive rights to its recordings, so link to them and don't copy them.
- Audio for "Your lines" would need a server and a login to control costs. Clips made in advance don't.

## Ideas we put off

- **Record and compare:** students record themselves and play it back beside a model clip, all in the browser. Needs audio first.
- **A methodology page,** once the trial shows which parts of the method work.
- **Splitting the dictionary,** if the 785 KB download is still slow on phones.

## Design decisions to keep

- Say what the site offers, not what's missing or planned.
- Use British English spellings.
- Full-width lines separate parts of the page. Content-width lines separate sections.
- Light yellow is for the page header and the pronunciation panel. Stronger yellow marks words that change. Avoid adding other yellow panels.
- Only give simple spellings for the target accent. The same spelling can mean different sounds in two accents.

## If this becomes commercial

Britfone is MIT-licensed, but its README says it drew on commercial dictionaries, including Oxford and Cambridge. Get advice before relying on it.
