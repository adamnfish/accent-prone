# Accent Prone

Accent coaching for actors, focused on how vowels shift between English accents. It's a static site: no server, no login.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests, including checks on every accent pack
npm run check    # build, unit tests and browser tests
```

Browser tests use Playwright's Chromium (`npx playwright install chromium`), or set `CHROMIUM_PATH` to use your own.
Set `BASE_URL` to run them against a deployed site.

- **Add an accent:** see [docs/adding-an-accent.md](docs/adding-an-accent.md). It's one folder, with no code changes.
- **What's been checked and what hasn't:** see [docs/evaluation.md](docs/evaluation.md).

## How it works

- `packs/` holds one folder per accent. `scripts/load-packs.ts` validates them at build time.
- `scripts/build-lexicon.ts` combines American and British dictionaries to work out each word's vowel group.
- `src/phonetics/transcribe.ts` turns text into a pronunciation using that lexicon and a pack.
- `src/phonetics/vowels.ts` places vowels on the chart and calculates the shift between two packs.
