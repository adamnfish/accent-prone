# Next steps

Where things stood at the end of the first draft (December 2026), for picking up after a trial with a student.

## What to find out from the trial

Give the student a short script and an accent they don't know, and watch without helping.

- Can they read the simple spellings without opening the guide?
- Does the vowel chart help, or do they scroll past it?
- Do the mouth-position cues help or get in the way?
- Where do they get stuck because they can't hear the sound?
- Which accent do they need next?

## Which accents next?

If the student needs a particular accent, start there. Otherwise, these are the options.

**UK:** London, East London, Manchester and Birmingham. East London and Birmingham would add the most variety. Manchester shares a lot with Leeds and Liverpool.

**US:** California needs a clear contrast.

- **New York** is the most distinctive and widely recognised.
- **Boston** is a good second East Coast choice: "car" loses its R and has a vowel made further forward. There isn't really a generic East Coast accent, as the big cities differ from each other.
- **General American** (often linked with Ohio, though Ohio has several accents) would sound close to California, so it's less useful as a target. It could be a valuable *starting* accent for American students.

If two is enough for now, New York and California cover the range well.

**Australia:** Sydney or Melbourne. They're similar, so one page is enough.

### What the current design can't do yet

- **Scottish accents, especially Glasgow.** Many speakers use different vowels in "fern", "fir" and "fur", but our dictionary puts all three in one group. This needs a change to the lexicon, not just a new pack.
- **Traditional New York and Boston accents** often keep "marry", "merry" and "Mary" apart, but the `americanWords` rule merges them. That rule would need splitting first.
- **New consonant features** may need a new rule in the code, as Liverpool's K and T did.

## Audio

Probably the biggest gap. We'd prefer generated audio to recordings.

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
