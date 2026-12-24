/**
 * Combines CMUdict (American) and Britfone (British) into public/lexicon.txt:
 *   word<TAB>code      one character per sound; see src/phonetics/sets.ts
 * A leading "?" marks words whose vowel group had to be guessed.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CODE, SOFT_YOD, WEAK_KIT, WHAT, isVowelCode, type LexicalSet } from '../src/phonetics/sets.ts'

const root = join(import.meta.dirname, '..')
const CONS: Record<string, string> = {
  P: 'p', B: 'b', T: 't', D: 'd', K: 'k', G: 'g', F: 'f', V: 'v', TH: 'θ', DH: 'ð', S: 's', Z: 'z',
  SH: 'ʃ', ZH: 'ʒ', CH: 'ʧ', JH: 'ʤ', M: 'm', N: 'n', NG: 'ŋ', L: 'l', R: 'r', W: 'w', Y: 'j', HH: 'h',
}
const FORCE_WORDS = new Set('force port sport support report court fourth forth sword torn worn sworn shorn borne hoarse coarse course source horde deport export import transport portion proportion divorce porch glory story'.split(' '))

/** The dictionaries list only the unstressed form of these. transcribe.ts weakens them in context. */
const FULL_FORMS: Record<string, [string, LexicalSet | typeof WHAT, string]> = {
  a: ['', 'FACE', ''], an: ['', 'TRAP', 'n'], and: ['', 'TRAP', 'nd'], are: ['', 'START', 'r'], as: ['', 'TRAP', 'z'],
  at: ['', 'TRAP', 't'], be: ['b', 'FLEECE', ''], can: ['k', 'TRAP', 'n'], does: ['d', 'STRUT', 'z'], for: ['f', 'FORCE', 'r'],
  from: ['fr', WHAT, 'm'], had: ['h', 'TRAP', 'd'], has: ['h', 'TRAP', 'z'], have: ['h', 'TRAP', 'v'], he: ['h', 'FLEECE', ''],
  just: ['ʤ', 'STRUT', 'st'], me: ['m', 'FLEECE', ''], of: ['', WHAT, 'v'], shall: ['ʃ', 'TRAP', 'l'], than: ['ð', 'TRAP', 'n'],
  that: ['ð', 'TRAP', 't'], the: ['ð', 'commA', ''], them: ['ð', 'DRESS', 'm'], to: ['t', 'GOOSE', ''], us: ['', 'STRUT', 's'],
  was: ['w', WHAT, 'z'], you: ['j', 'GOOSE', ''], your: ['j', 'FORCE', 'r'], "you're": ['j', 'FORCE', 'r'],
}

interface Phone { p: string; stress: string }
const readCmu = () => {
  const out = new Map<string, Phone[][]>()
  for (const line of readFileSync(join(root, 'data/cmudict.dict'), 'utf8').split('\n')) {
    const [head, ...phones] = line.replace(/#.*/, '').trim().split(/\s+/)
    const word = head?.replace(/\(\d+\)$/, '')
    if (!word || !/^[a-z][a-z']*$/.test(word)) continue
    const parsed = phones.map((x) => ({ p: x.replace(/\d/, ''), stress: x.match(/\d/)?.[0] ?? '' }))
    out.set(word, [...(out.get(word) ?? []), parsed])
  }
  return out
}
interface British { phones: string[]; stressed: number }
const readBritfone = () => {
  const out = new Map<string, British[]>()
  for (const line of readFileSync(join(root, 'data/britfone.csv'), 'utf8').split('\n')) {
    const comma = line.indexOf(',')
    if (comma < 0) continue
    const word = line.slice(0, comma).replace(/\(\d+\)$/, '').toLowerCase()
    const marked = line.slice(comma + 1).trim().split(/\s+/)
    const phones = marked.map((x) => x.replace(/[ˈˌ]/g, ''))
    const stressed = marked.filter((_, i) => RP_VOWEL.test(phones[i]!)).findIndex((x) => x.startsWith('ˈ'))
    out.set(word, [...(out.get(word) ?? []), { phones, stressed }])
  }
  return out
}
const RP_VOWEL = /^[æɐɑɒɔəɛɜɪiuʊae]/
const isCmuVowel = (x: Phone | undefined) => x !== undefined && x.stress !== ''

function forceOrNorth(word: string): LexicalSet {
  return FORCE_WORDS.has(word) || /ore|oar|our|oor/.test(word) ? 'FORCE' : 'NORTH'
}

/** Group for a vowel when only the American pronunciation is known. */
function fromUs(word: string, ph: Phone[], i: number): { set: LexicalSet; guess: boolean } {
  const { p, stress } = ph[i]!
  const r = ph[i + 1]?.p === 'R'
  const next = ph[i + 1]?.p ?? ''
  const after = ph[i + 2]?.p ?? ''
  const rv = r && isCmuVowel(ph[i + 2])
  const ok = (set: LexicalSet) => ({ set, guess: false })
  switch (p) {
    case 'AA': return r ? { set: 'START', guess: rv } : { set: 'LOT', guess: true }
    case 'AE': return { set: 'TRAP', guess: ['F', 'TH', 'S'].includes(next) || (['N', 'M'].includes(next) && ['S', 'T', 'D', 'CH', 'P'].includes(after)) }
    case 'AH': return ok(stress === '0' ? 'commA' : 'STRUT')
    case 'AO': return r ? ok(forceOrNorth(word)) : { set: 'THOUGHT', guess: true }
    case 'AW': return ok('MOUTH')
    case 'AY': return ok('PRICE')
    case 'EH': return rv ? { set: 'DRESS', guess: true } : ok(r ? 'SQUARE' : 'DRESS')
    case 'ER': return ok(stress === '0' ? 'lettER' : 'NURSE')
    case 'EY': return ok('FACE')
    case 'IH': return r ? { set: 'NEAR', guess: rv } : ok('KIT')
    case 'IY': return stress === '0' ? ok('happY') : ok(r ? 'NEAR' : 'FLEECE')
    case 'OW': return ok('GOAT')
    case 'OY': return ok('CHOICE')
    case 'UH': return ok(r ? 'CURE' : 'FOOT')
    case 'UW': return ok('GOOSE')
    default: throw new Error(`Unknown vowel ${p} in ${word}`)
  }
}

/** Code for a vowel when both pronunciations are known. */
function fromBoth(word: string, rp: string, ph: Phone[], i: number): string {
  const us = ph[i]!
  const r = us.p === 'ER' || ph[i + 1]?.p === 'R'
  const set = (s: LexicalSet) => CODE[s]
  switch (rp) {
    case 'æ': return set('TRAP')
    case 'ɑː': return us.p === 'AE' ? set('BATH') : r ? set('START') : set('PALM')
    case 'ɒ': return us.p === 'AH' ? WHAT : us.p === 'AO' ? set('CLOTH') : set('LOT')
    case 'ɔː': return r ? set(forceOrNorth(word)) : set('THOUGHT')
    case 'ɛə': return set('SQUARE')
    case 'ɪə': return set('NEAR')
    case 'ʊə': return set('CURE')
    case 'ɜː': return set('NURSE')
    case 'ə': return us.p === 'ER' ? set('lettER') : set('commA')
    case 'ɐ': return set('STRUT')
    case 'ɛ': return set('DRESS')
    case 'ɪ': return us.stress === '0' && us.p === 'AH' ? WEAK_KIT : set('KIT')
    case 'i': return set('happY')
    case 'iː': return set('FLEECE')
    case 'uː': return set('GOOSE')
    case 'ʊ': return set('FOOT')
    case 'eɪ': return set('FACE')
    case 'aɪ': return set('PRICE')
    case 'ɔɪ': return set('CHOICE')
    case 'aʊ': return set('MOUTH')
    case 'əʊ': return set('GOAT')
    default: throw new Error(`Unknown British vowel "${rp}" in ${word}`)
  }
}

function encode(ph: Phone[], vowel: (i: number, n: number) => string, softYod: (i: number) => boolean = () => false): string {
  let out = ''
  let n = 0
  ph.forEach((x, i) => {
    if (!isCmuVowel(x)) { out += CONS[x.p]; return }
    if (softYod(n)) out += SOFT_YOD
    out += (x.stress === '1' ? "'" : x.stress === '2' ? ',' : '') + vowel(i, n++)
    if (x.p === 'ER') out += 'r'
  })
  return out
}

export function buildLexicon(): Map<string, string> {
  const cmu = readCmu()
  const brit = readBritfone()
  const out = new Map<string, string>()
  for (const [word, usVariants] of cmu) {
    for (const { phones: rp, stressed } of brit.get(word) ?? []) {
      const rpVowels = rp.flatMap((x, i) => (RP_VOWEL.test(x) ? [{ v: x, yod: rp[i - 1] === 'j' }] : []))
      const fits = usVariants.filter((v) => v.filter(isCmuVowel).length === rpVowels.length)
      const us = fits.find((v) => v.filter(isCmuVowel)[stressed]?.stress === '1') ?? fits[0]
      if (!us) continue
      const usVowelAt = us.flatMap((x, i) => (isCmuVowel(x) ? [i] : []))
      out.set(word, encode(us, (i, n) => fromBoth(word, rpVowels[n]!.v, us, i),
        (n) => rpVowels[n]!.yod && ['T', 'D', 'N', 'S', 'Z', 'L', 'TH'].includes(us[usVowelAt[n]! - 1]?.p ?? '')))
      break
    }
  }
  const known = new Map(out)
  const SUFFIXES = ["'s", 'ers', 'ing', 'est', 'es', 'ed', 'er', 'ly', 's', 'd', 'y']
  const vowelsOf = (code: string) => [...code].filter(isVowelCode)
  for (const [word, [us]] of cmu) {
    if (out.has(word)) continue
    // "baths" and "laughing" take their first vowel group from "bath" and "laugh".
    const stem = SUFFIXES.filter((s) => word.endsWith(s) && word.length - s.length > 2)
      .flatMap((s) => [word.slice(0, -s.length), word.slice(0, -s.length) + 'e']).map((s) => known.get(s)).find(Boolean)
    const stemVowels = stem ? vowelsOf(stem) : []
    let guessed = false
    const code = encode(us!, (i, n) => {
      if (stemVowels[n] !== undefined) return stemVowels[n]
      const { set, guess } = fromUs(word, us!, i)
      guessed ||= guess
      return CODE[set]
    })
    out.set(word, (guessed ? '?' : '') + code)
  }
  for (const [word, [onset, vowel, coda]] of Object.entries(FULL_FORMS)) {
    out.set(word, `${onset}'${vowel === WHAT ? WHAT : CODE[vowel]}${coda}`)
  }
  return out
}

if (process.argv[1] === import.meta.filename) {
  const lexicon = buildLexicon()
  mkdirSync(join(root, 'public'), { recursive: true })
  const lines = [...lexicon].sort(([a], [b]) => (a < b ? -1 : 1)).map(([w, c]) => `${w}\t${c}`)
  writeFileSync(join(root, 'public/lexicon.txt'), lines.join('\n'))
  const guessed = lines.filter((l) => l.includes('\t?')).length
  console.log(`Lexicon: ${lines.length} words, ${guessed} with a guessed vowel group`)
}
