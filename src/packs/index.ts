import { comingSoon, miniLexicon, packs } from 'virtual:packs'

export const accents = packs
export { comingSoon }
export const sentenceLexicon = new Map(miniLexicon)
export const findAccent = (id: string | null | undefined) => accents.find((a) => a.pack.id === id)
export const REGIONS = ['UK', 'US', 'Australia'] as const
export type AccentEntry = (typeof accents)[number]
