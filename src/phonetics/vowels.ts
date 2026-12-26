import type { Pack, Vowel } from '../packs/schema.ts'
import { SETS, type LexicalSet } from './sets.ts'

/** Position in the mouth: x runs front (0) to back (1), y runs high (0) to low (1). */
export interface Point { x: number; y: number }
interface Quality extends Point { round: boolean }

const q = (x: number, y: number, round = false): Quality => ({ x, y, round })
/** Schematic positions following the layout of the standard IPA vowel chart. */
const BASE: Record<string, Quality> = {
  i: q(0, 0), y: q(0, 0, true), ɨ: q(0.5, 0), ʉ: q(0.5, 0, true), ɯ: q(1, 0), u: q(1, 0, true),
  ɪ: q(0.2, 0.17), ʊ: q(0.82, 0.17, true),
  e: q(0, 0.33), ø: q(0, 0.33, true), ɘ: q(0.5, 0.33), ɵ: q(0.5, 0.33, true), ɤ: q(1, 0.33), o: q(1, 0.33, true),
  ə: q(0.5, 0.5), ɚ: q(0.5, 0.5),
  ɛ: q(0, 0.67), œ: q(0, 0.67, true), ɜ: q(0.5, 0.67), ɝ: q(0.5, 0.67), ʌ: q(1, 0.67), ɔ: q(1, 0.67, true),
  æ: q(0, 0.84), ɐ: q(0.5, 0.84), a: q(0, 1), ɑ: q(1, 1), ɒ: q(1, 1, true),
}
const MARKS: Record<string, [number, number]> = {
  '\u031f': [-0.18, 0], '\u0320': [0.25, 0], '\u031d': [0, -0.1], '\u031e': [0, 0.1], '\u0308': [0, 0],
}

export interface Shape { start: Quality; end: Quality; glides: boolean; long: boolean; rColoured: boolean }

export function parseVowel(ipa: string): Shape {
  const found: Quality[] = []
  for (const c of ipa.normalize('NFD')) {
    const base = BASE[c]
    const mark = MARKS[c]
    const last = found.at(-1)
    if (base) found.push({ ...base })
    else if (mark && last) {
      last.x = c === '\u0308' ? last.x + (0.5 - last.x) / 2 : Math.min(1, Math.max(0, last.x + mark[0]))
      last.y = Math.min(1, Math.max(0, last.y + mark[1]))
    } else if (c !== 'ː' && c !== 'ɹ') throw new Error(`No chart position for "${c}" in /${ipa}/`)
  }
  if (!found.length) throw new Error(`/${ipa}/ has no vowel`)
  return { start: found[0]!, end: found.at(-1)!, glides: found.length > 1, long: ipa.includes('ː'), rColoured: /[ɹɚɝ]/.test(ipa) }
}

export const precise = (v: Vowel) => v.narrow ?? v.ipa

/**
 * American transcriptions leave out length marks by convention, so a missing mark there says
 * nothing about length. Only compare length when both accents use it. One or two marks, as on the
 * Southern US "my", don't count as using it.
 */
const marksLength = (p: Pack) => SETS.filter((s) => p.vowels[s].ipa.includes('ː')).length > 2
export function comparable(a: Pack, b: Pack): (ipa: string) => string {
  return marksLength(a) === marksLength(b) ? (ipa) => ipa : (ipa) => ipa.replaceAll('ː', '')
}

export interface Shift { set: LexicalSet; from: string; to: string; moves: string[]; size: number }

/** What a learner has to change, in plain words, to get from one vowel to another. */
export function describeShift(from: string, to: string): string[] {
  if (from === to) return []
  const a = parseVowel(from)
  const b = parseVowel(to)
  const moves: string[] = []
  const dx = b.start.x - a.start.x
  const dy = b.start.y - a.start.y
  const amount = (d: number) => (Math.abs(d) < 0.25 ? 'a little ' : Math.abs(d) > 0.6 ? 'much ' : '')
  if (Math.abs(dy) > 0.08) moves.push(`${a.glides || b.glides ? 'start with the tongue' : 'tongue'} ${amount(dy)}${dy < 0 ? 'higher' : 'lower'}`)
  if (Math.abs(dx) > 0.08) moves.push(`${a.glides || b.glides ? 'start' : 'tongue'} ${amount(dx)}further ${dx < 0 ? 'forward' : 'back'}`)
  if (a.start.round !== b.start.round) moves.push(b.start.round ? 'round the lips' : 'relax the lips, no rounding')
  if (a.glides && !b.glides) moves.push('hold one steady sound, with no glide')
  if (!a.glides && b.glides) moves.push('let the sound glide')
  if (a.glides && b.glides && Math.hypot(a.end.x - b.end.x, a.end.y - b.end.y) > 0.1) moves.push('glide to a different finish')
  if (a.long !== b.long && !a.glides && !b.glides) moves.push(b.long ? 'make it longer' : 'make it shorter')
  if (a.rColoured !== b.rColoured) moves.push(b.rColoured ? 'curl or bunch the tongue for the R' : 'drop the R')
  return moves
}

/** Shifts between any two packs, biggest movement first. Unchanged vowels are left out. */
export function shiftsBetween(from: Pack, to: Pack): Shift[] {
  const level = comparable(from, to)
  return SETS.flatMap((set) => {
    const a = level(precise(from.vowels[set]))
    const b = level(precise(to.vowels[set]))
    const moves = describeShift(a, b)
    if (!moves.length) return []
    const [s, t] = [parseVowel(a), parseVowel(b)]
    const size = Math.hypot(s.start.x - t.start.x, s.start.y - t.start.y) + Math.hypot(s.end.x - t.end.x, s.end.y - t.end.y)
      + (s.glides !== t.glides ? 0.3 : 0) + (s.rColoured !== t.rColoured ? 0.3 : 0)
    return [{ set, from: a, to: b, moves, size }]
  }).sort((a, b) => b.size - a.size)
}

export interface Change extends Shift { sets: LexicalSet[] }

/** The most useful shifts to practise: identical moves merged, and the accent's signature vowels first. */
export function mainChanges(from: Pack, to: Pack): Change[] {
  const merged = new Map<string, Change>()
  const rank = (s: LexicalSet) => { const i = to.signature.indexOf(s); return i < 0 ? to.signature.length : i }
  for (const shift of shiftsBetween(from, to).sort((a, b) => rank(a.set) - rank(b.set) || b.size - a.size)) {
    const key = `${shift.from}→${shift.to}`
    const known = merged.get(key)
    if (known) known.sets.push(shift.set)
    else merged.set(key, { ...shift, sets: [shift.set] })
  }
  return [...merged.values()]
}

/** A word the learner already says with the target vowel, in their own accent. */
export function familiarWord(from: Pack, to: Pack, set: LexicalSet): string | undefined {
  const level = comparable(from, to)
  const target = level(precise(to.vowels[set]))
  const match = SETS.find((s) => level(precise(from.vowels[s])) === target)
  return match && from.vowels[match].examples[0]
}
