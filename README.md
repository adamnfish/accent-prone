# Accent Prone

Accent coaching for actors, focused on how vowels shift between English accents. It's a static site: no server, no login.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests, including checks on every accent pack
npm run check    # build, unit tests and browser tests
```

`npm run test:e2e` runs the browser tests alone. Both commands first download the version of Chromium that Playwright needs, if it's missing.
To use your own browser, run `CHROMIUM_PATH=/path/to/chromium npx playwright test`. Set `BASE_URL` to test a deployed site.

Pull requests, including Dependabot's, run the same checks on GitHub. Each run's summary page has a `playwright-report` to download, with screenshots of every page and a trace for any failure. Unzip it and run `npx playwright show-report <folder>`.

- **Add an accent:** see [docs/adding-an-accent.md](docs/adding-an-accent.md). It's one folder, usually with no code changes.
- **What's been checked and what hasn't:** see [docs/evaluation.md](docs/evaluation.md).
- **What to do next:** see [docs/next-steps.md](docs/next-steps.md).

## How it works

- `packs/` holds one folder per accent. `scripts/load-packs.ts` validates them at build time.
- `scripts/build-lexicon.ts` combines American and British dictionaries to work out each word's vowel group.
- `src/phonetics/transcribe.ts` turns text into a pronunciation using that lexicon and a pack.
- `src/phonetics/numbers.ts` writes the numbers in a script as words, so they can be looked up.
- `src/phonetics/listenFor.ts` finds the words in a practice sentence that have each sound to listen for.
- `src/phonetics/vowels.ts` places vowels on the chart and calculates the shift between two packs.
- `src/components/chartLayout.ts` decides what each vowel chart shows, and keeps its labels clear of the arrows.

## Licence

The code, documentation and written accent packs are under the [MIT licence](LICENSE).

The dictionaries in `data/` keep their own licences: [CMUdict](data/cmudict.LICENSE) and [Britfone](data/britfone.LICENSE.txt). Any audio is covered only by a licence stated alongside it. The notices for everything included in the published site are in [`public/licences.txt`](public/licences.txt).
