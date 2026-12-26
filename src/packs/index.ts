import { miniLexicon, packs } from 'virtual:packs'

export const accents = packs
export const sentenceLexicon = new Map(miniLexicon)
export const findAccent = (id: string | null | undefined) => accents.find((a) => a.pack.id === id)
export const REGIONS = ['Southern England', 'The Midlands', 'Northern England', 'Scotland and Wales', 'US', 'Australia'] as const
export type AccentEntry = (typeof accents)[number]
