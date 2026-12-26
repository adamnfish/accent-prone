# Accent Prone

[README.md](README.md) covers setup, commands and how the code fits together.

## Releasing

- When working for the repository's owner, release finished, tested work without asking, unless they say otherwise. If they ask to discuss something first, do that before building it.
- Work on a branch and open a pull request. Merge it once its checks pass.
- Merging to `main` deploys the site, then runs smoke tests against it. Check that both succeed.

## Writing

- Use British English everywhere, including comments and commits, except where code needs American spellings.
- On the site, say what it offers, not what's missing or planned. Gaps and plans belong in `docs/`.
- Keep to the "Design decisions to keep" in [docs/next-steps.md](docs/next-steps.md).

## Accents

- [docs/adding-an-accent.md](docs/adding-an-accent.md) explains how to write a pack.
- When you add or change an accent, record what's uncertain about it in [docs/evaluation.md](docs/evaluation.md).

## Testing

- Run `npm run check` before releasing. The browser tests take a few minutes.
- Look at the pages you changed in `screenshots/`, at both desktop and phone sizes.
