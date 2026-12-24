/** The 27 keyword groups (Wells's lexical sets plus three weak vowels) that every pack describes. */
export const SETS = [
  'KIT', 'DRESS', 'TRAP', 'LOT', 'STRUT', 'FOOT', 'BATH', 'CLOTH', 'NURSE',
  'FLEECE', 'FACE', 'PALM', 'THOUGHT', 'GOAT', 'GOOSE', 'PRICE', 'CHOICE', 'MOUTH',
  'NEAR', 'SQUARE', 'START', 'NORTH', 'FORCE', 'CURE', 'happY', 'lettER', 'commA',
] as const
export type LexicalSet = (typeof SETS)[number]

/**
 * Single-character codes used in the lexicon. Two extra codes cover vowels that
 * belong to different groups in British and American English:
 *   0  weak "i" as in the ending of "wanted" (KIT, or commA where weak vowels merge)
 *   1  "what", "was", "from" (LOT, or STRUT in American accents)
 */
export const WEAK_KIT = '0'
export const WHAT = '1'
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ2'
export const CODE = Object.fromEntries(SETS.map((s, i) => [s, LETTERS[i]!])) as Record<LexicalSet, string>
export const SET_OF: Record<string, LexicalSet> = Object.fromEntries(SETS.map((s, i) => [LETTERS[i]!, s]))
export const isVowelCode = (c: string | undefined) => c !== undefined && /[A-Z012]/.test(c)
/** A "y" sound that British accents keep and most American ones drop, as in "new". */
export const SOFT_YOD = 'y'
/** Groups whose vowel was historically followed by R. */
export const R_SETS: ReadonlySet<string> = new Set<LexicalSet>([
  'NURSE', 'NEAR', 'SQUARE', 'START', 'NORTH', 'FORCE', 'CURE', 'lettER',
])
