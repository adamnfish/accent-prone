/** Words this one could be built from: "calves" from "calf", "fogged" from "fog", "aunt's" from "aunt". */
function stems(word: string): string[] {
  const base = word.replace(/'s?$/, '')
  return [base, ...['ed', 'es', 'ers', 'er', 'ing', 'ly', 's', 'y'].flatMap((ending) => {
    const stem = base.slice(0, -ending.length)
    if (!base.endsWith(ending) || stem.length < 3) return []
    // "Surely" keeps the E of "sure", so "surly" isn't from it.
    return [stem, ...(ending === 'ly' ? [] : [`${stem}e`]), ...(stem.at(-1) === stem.at(-2) ? [stem.slice(0, -1)] : []), ...(stem.endsWith('v') ? [`${stem.slice(0, -1)}f`] : [])]
  })]
}

/** The listed word that this one is, or is a form of. A listing for the exact word wins. */
export function findListed(word: string, isListed: (word: string) => boolean): string | undefined {
  return [word, ...stems(word)].find(isListed)
}
