/**
 * Combines CMUdict (American) and Britfone (British) into public/lexicon.txt:
 *   word<TAB>code      one character per sound; see src/phonetics/sets.ts
 * A leading "?" marks words whose vowel group had to be guessed.
 * Words said differently in Britain and America have both: british|american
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
  was: ['w', WHAT, 'z'], will: ['w', 'KIT', 'l'], you: ['j', 'GOOSE', ''], your: ['j', 'FORCE', 'r'], "you're": ['j', 'FORCE', 'r'],
}

/** Britfone's stress for these is a mistake or a rarer variant, so they keep CMUdict's. */
const DOUBTFUL_STRESS = new Set(('abstracts advert approximation beethoven chandelier coincide coincides contact contacted contacts conversely default differentiate divert downstairs downtown eighteen eighteenth '
  + 'fifteen fourteen fourteenth halfway inlay innate intern kiosk lapel linguist nearby nineteen outside outsider outsiders overcame overnight '
  + 'seventeen sixteen surmise syntactic thanksgiving thirteen transplant worldwide').split(' '))

/** Words missing from both dictionaries, and abbreviations that CMUdict reads another way ("Dr" as "drive"). */
const EXTRA: Record<string, string> = {
  innit: "'AnAt", cos: `k'${WHAT}z`, erm: "'Irm", sorta: "s'Vrt2", cuppa: "k'Ep2", wotcha: "w'Dʧ2", halfpenny: "h'KpnY", m: "'Bm",
}
const SAME_AS: Record<string, string> = { dr: 'doctor', st: 'saint', vs: 'versus' }

/** Consonants that CMUdict gets wrong, or that differ in Britain. The first match in the word changes. */
const CONSONANT_FIXES: Record<string, { from: string; to: string; britishOnly?: boolean }> = {
  houses: { from: 's', to: 'z' }, moses: { from: 's', to: 'z' },
  erase: { from: 's', to: 'z', britishOnly: true }, erased: { from: 's', to: 'z', britishOnly: true },
  glasgow: { from: 's', to: 'z', britishOnly: true }, lesley: { from: 's', to: 'z', britishOnly: true },
  figure: { from: 'j', to: '', britishOnly: true }, figures: { from: 'j', to: '', britishOnly: true }, figured: { from: 'j', to: '', britishOnly: true },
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
/** `stress` has one mark per vowel, in CMUdict's notation: 1 main, 2 secondary, 0 none. */
interface British { phones: string[]; stress: string[] }
const readBritfone = () => {
  const out = new Map<string, British[]>()
  for (const line of readFileSync(join(root, 'data/britfone.csv'), 'utf8').split('\n')) {
    const comma = line.indexOf(',')
    if (comma < 0) continue
    const word = line.slice(0, comma).replace(/\(\d+\)$/, '').toLowerCase()
    const marked = line.slice(comma + 1).trim().split(/\s+/)
    const phones = marked.map((x) => x.replace(/[ˈˌ]/g, ''))
    const stress = marked.filter((_, i) => RP_VOWEL.test(phones[i]!)).map((x) => (x.startsWith('ˈ') ? '1' : x.startsWith('ˌ') ? '2' : '0'))
    out.set(word, [...(out.get(word) ?? []), { phones, stress }])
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

/** The groups each American vowel can stand for. In any other group, American accents need their own code. */
const AMERICAN_GROUPS: Record<string, (LexicalSet | typeof WHAT | typeof WEAK_KIT)[]> = {
  AA: ['LOT', 'PALM', 'START', 'CLOTH', 'THOUGHT', WHAT], AE: ['TRAP', 'BATH'], AH: ['commA', 'STRUT', WEAK_KIT, WHAT],
  AO: ['THOUGHT', 'CLOTH', 'LOT', 'NORTH', 'FORCE'], AW: ['MOUTH'], AY: ['PRICE'], EH: ['DRESS', 'SQUARE'],
  ER: ['lettER', 'NURSE', 'STRUT'], EY: ['FACE'], IH: ['KIT', 'NEAR', WEAK_KIT], IY: ['FLEECE', 'happY', 'NEAR', 'KIT'],
  OW: ['GOAT'], OY: ['CHOICE'], UH: ['FOOT', 'CURE'], UW: ['GOOSE'],
}
function american(word: string, ph: Phone[], i: number, code: string): string {
  const { p } = ph[i]!
  const fits = AMERICAN_GROUPS[p]!.some((g) => (g === WHAT || g === WEAK_KIT ? g : CODE[g]) === code)
    || (p === 'EH' && ph[i + 1]?.p === 'R' && code === CODE.TRAP) // "marry" merges by rule
  return fits ? code : CODE[fromUs(word, ph, i).set]
}

/** The letters that spell each vowel, or nothing if they don't line up. `r` is true when an R comes next. */
function vowelLetters(word: string, count: number): { letters: string; r: boolean }[] | undefined {
  const groups = [...word.replaceAll("'", '').matchAll(/([aeiouy]+w?)(r?)/g)].map((m) => ({ letters: m[1]!, r: m[2] !== '' }))
  if (groups.length === count + 1 && /[^aeiouy]e[sd]?$/.test(word)) groups.pop()
  return groups.length === count ? groups : undefined
}

/**
 * Learns which British group an American vowel belongs to, from the words in both dictionaries.
 * It goes by the sounds and spelling around the vowel: the "a" in "-ance" is usually BATH.
 */
class VowelGuesser {
  private seen = new Map<string, Map<string, number>>()

  /** Descriptions of a vowel's surroundings, most specific first. */
  private contexts(word: string, ph: Phone[], i: number): string[] {
    const vowels = ph.filter(isCmuVowel)
    const spelt = vowelLetters(word, vowels.length)?.[vowels.indexOf(ph[i]!)]?.letters
    const [before, next, after] = [i - 1, i + 1, i + 2].map((k) => ph[k]?.p ?? '#')
    const v = `${ph[i]!.p}${ph[i]!.stress}${next === 'R' ? 'r' : ''}`
    const withSpelling = (...parts: (string | undefined)[]) => (spelt ? [[v, ...parts, spelt].join(' ')] : [])
    return [
      ...withSpelling('a', before, next, after), ...withSpelling('b', next, after), ...withSpelling('c', next),
      `${v} d ${before} ${next} ${after}`, ...withSpelling('e'), `${v} f ${next} ${after}`, `${v} g ${next}`,
    ]
  }

  learn(word: string, ph: Phone[], i: number, code: string) {
    for (const c of this.contexts(word, ph, i)) {
      const counts = this.seen.get(c) ?? new Map<string, number>()
      counts.set(code, (counts.get(code) ?? 0) + 1)
      this.seen.set(c, counts)
    }
  }

  guess(word: string, ph: Phone[], i: number): { code: string; guess: boolean } {
    for (const c of this.contexts(word, ph, i)) {
      // A stressed vowel is never "uh".
      const counts = [...(this.seen.get(c) ?? [])].filter(([code]) => ph[i]!.stress !== '1' || (code !== CODE.commA && code !== WEAK_KIT))
      const total = counts.reduce((sum, [, n]) => sum + n, 0)
      if (total < 2) continue
      const [code, n] = counts.reduce((a, b) => (b[1] > a[1] ? b : a))
      return { code, guess: n / (total + 0.5) < 0.7 }
    }
    const { set, guess } = fromUs(word, ph, i)
    return { code: CODE[set], guess }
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
    // "Associate" has the "ee" of "happy" before its next vowel.
    case 'ɪ': return us.p === 'IY' && isCmuVowel(ph[i + 1]) ? set('happY') : us.stress === '0' && us.p === 'AH' ? WEAK_KIT : set('KIT')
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

/** "Wanted" and "horses" end in the weak "i", whichever symbol the dictionaries chose. The end of "thirty" is never stressed. */
function weakEnding(word: string, code: string): string {
  const ending = /[td]ed$/.test(word) ? /(?<=[td])[A2](?=d$)/ : /es$/.test(word) ? /(?<=[szʃʒʧʤ])[A2](?=z$)/ : undefined
  const relaxed = code.replaceAll(`,${CODE.happY}`, CODE.happY)
  return ending ? relaxed.replace(ending, WEAK_KIT) : relaxed
}

/** How many T sounds an American variant writes as D, as in "thirdy". */
const tapped = (ph: Phone[], rp: string[]) => Math.max(0, rp.filter((x) => x === 't').length - ph.filter((x) => x.p === 'T').length)

const stressOf = (ph: Phone[]) => ph.filter(isCmuVowel).map((x) => x.stress)
const withStress = (ph: Phone[], stress: string[]) => {
  let n = 0
  return ph.map((x) => (isCmuVowel(x) ? { ...x, stress: stress[n++]! } : x))
}
/**
 * Britfone writes the end of "area" and "actual" as one vowel where CMUdict has two.
 * This splits them, so that the two pronunciations line up.
 */
function alignTo(us: Phone[], { phones, stress }: British): British {
  const usVowels = us.flatMap((x, i) => (isCmuVowel(x) ? [{ p: x.p, hiatus: isCmuVowel(us[i + 1]) }] : []))
  if (phones.filter((x) => RP_VOWEL.test(x)).length >= usVowels.length) return { phones, stress }
  const out: British = { phones: [], stress: [] }
  let n = 0
  for (const x of phones) {
    if (!RP_VOWEL.test(x)) { out.phones.push(x); continue }
    const mark = stress[n++]!
    const at = usVowels[out.stress.length]
    const first = at?.hiatus ? (x === 'ɪə' && at.p === 'IY' ? (mark === '0' ? 'i' : 'iː') : x === 'ʊə' && at.p === 'UW' ? 'uː' : undefined) : undefined
    if (first) { out.phones.push(first, 'ə'); out.stress.push(mark, '0') } else { out.phones.push(x); out.stress.push(mark) }
  }
  return out
}

/** How many vowels belong to different groups, so that "lead" the verb is matched with itself and not with the metal. */
function clashes(word: string, us: Phone[], variant: British): number {
  const rp = alignTo(us, variant).phones.filter((x) => RP_VOWEL.test(x))
  let n = 0
  return us.filter((x, i) => {
    if (!isCmuVowel(x)) return false
    const group = fromBoth(word, rp[n++]!, us, i)
    return american(word, us, i, group) !== group
  }).length
}

const BRITISH_CONS: Record<string, string> = { ɹ: 'r', dʒ: 'ʤ', tʃ: 'ʧ', ɡ: 'g' }

/** Words only Britfone has, such as "dodgy" and "councillor". Britfone leaves out silent Rs, so those come from the spelling. */
function fromBritfone(word: string, { phones, stress }: British): string | undefined {
  const spelt = vowelLetters(word, stress.length)
  let guessed = false
  let out = ''
  let n = 0
  for (const [i, x] of phones.entries()) {
    if (!RP_VOWEL.test(x)) {
      const c = BRITISH_CONS[x] ?? x
      if (!/^[ptkbdgfvθðszʃʒʧʤmnŋlrwjh]$/.test(c)) return undefined
      out += c === 'j' && /[tdnszlθ]$/.test(out) ? SOFT_YOD : c
      continue
    }
    const last = n === stress.length - 1
    const afterVowel = RP_VOWEL.test(phones[i - 1] ?? '')
    const r = x === 'ə' && last && /(er|or|our|ar|re)s?$/.test(word) || x === 'ə' && afterVowel && /[iy]r|our|ower/.test(word)
      || (spelt ? spelt[n]!.r : /^[ɪʊ]ə$/.test(x) && /ear|eer|ier|ere|our|ure/.test(word))
    const mark = stress[n++]
    // "Visual" and "industrial" have two vowels here, and no R.
    if ((x === 'ɪə' || x === 'ʊə') && !r) {
      out += (mark === '1' ? "'" : mark === '2' ? ',' : '') + CODE[x === 'ʊə' ? 'GOOSE' : mark === '0' ? 'happY' : 'FLEECE'] + CODE.commA
      continue
    }
    const guess = (set: LexicalSet) => { guessed = true; return CODE[set] }
    const vowel = x === 'ɑː' ? (r ? CODE.START : guess(/a(ff|ft|s[ckpst]|th|n[cst]|lf|lv)/.test(word) ? 'BATH' : 'PALM'))
      : x === 'ɒ' ? CODE[/^[fsθɹ]$/.test(phones[i + 1] ?? '') ? 'CLOTH' : 'LOT']
      : x === 'ɔː' ? (r ? CODE[forceOrNorth(word)] : spelt ? CODE.THOUGHT : guess('THOUGHT'))
      : x === 'ə' ? CODE[r ? 'lettER' : 'commA']
      : BRITISH_ONLY[x]
    if (vowel === undefined) return undefined
    out += (mark === '1' ? "'" : mark === '2' ? ',' : '') + vowel
    const silentR = (r && ['ɑː', 'ɔː', 'ə'].includes(x)) || ['ɜː', 'ɛə', 'ɪə', 'ʊə'].includes(x)
    if (silentR && phones[i + 1] !== 'ɹ') out += 'r'
  }
  return (guessed ? '?' : '') + weakEnding(word, out)
}
const BRITISH_ONLY: Record<string, string> = {
  æ: CODE.TRAP, ɛə: CODE.SQUARE, ɪə: CODE.NEAR, ʊə: CODE.CURE, ɜː: CODE.NURSE, ɐ: CODE.STRUT, ɛ: CODE.DRESS, ɪ: CODE.KIT, i: CODE.happY,
  iː: CODE.FLEECE, uː: CODE.GOOSE, ʊ: CODE.FOOT, eɪ: CODE.FACE, aɪ: CODE.PRICE, ɔɪ: CODE.CHOICE, aʊ: CODE.MOUTH, əʊ: CODE.GOAT,
}

const SUFFIXES = ["'s", 'ers', 'ing', 'est', 'es', 'ed', 'er', 'ly', 's', 'd', 'y']

export function buildLexicon(): Map<string, string> {
  const cmu = readCmu()
  const brit = readBritfone()
  const out = new Map<string, string>()
  const both = (word: string, ...codes: [string, string]) => {
    const fix = CONSONANT_FIXES[word]
    const [british, us] = codes.map((c, i) => {
      // British "military" ends in weak vowels, so they lose CMUdict's secondary stress.
      const ended = i === 0 ? weakEnding(word, c).replace(new RegExp(`,(?=[${CODE.commA}${CODE.lettER}])`, 'g'), '') : weakEnding(word, c)
      return fix && !(i === 1 && fix.britishOnly) ? ended.replace(fix.from, fix.to) : ended
    }) as [string, string]
    return british === us ? british : `${british}|${us}`
  }
  /** Words whose stress differs, so that "cafes" can follow "cafe". */
  const moved = new Map<string, { british: string[]; american: string[] }>()
  const guesser = new VowelGuesser()

  for (const [word, usVariants] of cmu) {
    for (const variant of brit.get(word) ?? []) {
      const count = ({ stress }: British) => stress.length
      const fits = usVariants.filter((v) => stressOf(v).length === count(alignTo(v, variant)))
        .sort((a, b) => clashes(word, a, variant) - clashes(word, b, variant) || tapped(a, variant.phones) - tapped(b, variant.phones))
      const main = variant.stress.indexOf('1')
      // If any American variant has the British stress, the difference isn't regional ("import" the noun and the verb).
      const shared = fits.find((v) => stressOf(v)[alignTo(v, variant).stress.indexOf('1')] === '1')
      const us = shared ?? fits[0]
      if (!us) continue
      const { phones: rp, stress } = alignTo(us, variant)
      const rpVowels = rp.flatMap((x, i) => (RP_VOWEL.test(x) ? [{ v: x, yod: rp[i - 1] === 'j' }] : []))
      const british = shared || main < 0 || DOUBTFUL_STRESS.has(word) ? us : withStress(us, stress)
      const code = (ph: Phone[], forUs: boolean) => {
        const vowelAt = ph.flatMap((x, i) => (isCmuVowel(x) ? [i] : []))
        return encode(ph,
          (i, n) => {
            const stressed = ph[i]!.stress === '1'
            const group = fromBoth(word, rpVowels[n]!.v, ph, i)
            // A vowel can be weak in Britain but stressed in America, as in "resource". And "uh" is never stressed.
            const weakInBritain = (forUs && british !== us && stress[n] === '0') || rpVowels[n]!.v === 'ə'
            if (stressed && weakInBritain) return CODE[fromUs(word, ph, i).set]
            return forUs ? american(word, ph, i, group) : group
          },
          (n) => rpVowels[n]!.yod && ['T', 'D', 'N', 'S', 'Z', 'L', 'TH'].includes(ph[vowelAt[n]! - 1]?.p ?? ''))
      }
      if (stressOf(british).indexOf('1') !== stressOf(us).indexOf('1')) moved.set(word, { british: stressOf(british), american: stressOf(us) })
      if (!FULL_FORMS[word]) us.filter(isCmuVowel).forEach((x, n) => { const i = us.indexOf(x); guesser.learn(word, us, i, fromBoth(word, rpVowels[n]!.v, us, i)) })
      out.set(word, both(word, code(british, false), code(us, true)))
      break
    }
  }

  const known = new Map(out)
  const vowelsOf = (code: string) => [...code].filter(isVowelCode)
  for (const [word, [us]] of cmu) {
    if (out.has(word)) continue
    // "baths" and "laughing" take their first vowel groups from "bath" and "laugh".
    const stem = SUFFIXES.filter((s) => word.endsWith(s) && word.length - s.length > 2)
      .flatMap((s) => [word.slice(0, -s.length), word.slice(0, -s.length) + 'e']).find((s) => known.has(s))
    const [stemBritish = '', stemAmerican = stemBritish] = stem ? known.get(stem)!.split('|') : []
    const stemSounds = stem ? cmu.get(stem)!.map((v) => v.filter(isCmuVowel)) : []
    let guessed = false
    const code = (ph: Phone[], stemCode: string, forUs: boolean) => {
      const stemVowels = vowelsOf(stemCode)
      const spelt = vowelLetters(word, stressOf(ph).length)
      const vowelAt = ph.flatMap((x, i) => (isCmuVowel(x) ? [i] : []))
      return encode(ph, (i, n) => {
        // Only trust the stem if it has the same vowel here: "themed" isn't from "them".
        const alike = stemSounds.some((v) => v[n]?.p === ph[i]!.p)
        const reduced = stemVowels[n] === CODE.commA && ph[i]!.stress !== '0'
        if (stemVowels[n] !== undefined && alike && !reduced) return stemVowels[n]
        const { code: group, guess } = guesser.guess(word, ph, i)
        guessed ||= guess
        return forUs ? american(word, ph, i, group) : group
        // CMUdict leaves out the Y sound that British accents have in "tunic".
      }, (n) => ['UW', 'UH'].includes(ph[vowelAt[n]!]!.p) && ['T', 'D', 'N'].includes(ph[vowelAt[n]! - 1]?.p ?? '') && /^(u|e[uw]|iew)/.test(spelt?.[n]?.letters ?? ''))
    }
    const shift = stem ? moved.get(stem) : undefined
    const stress = stressOf(us!)
    const follows = shift && stress.indexOf('1') === shift.american.indexOf('1')
    const british = follows ? withStress(us!, [...shift.british, ...stress.slice(shift.british.length)].slice(0, stress.length)) : us!
    const pair = both(word, code(british, stemBritish, false), code(us!, stemAmerican, true))
    out.set(word, (guessed ? '?' : '') + pair)
  }
  for (const [word, variants] of brit) {
    const code = /^[a-z][a-z']*$/.test(word) && !out.has(word) ? fromBritfone(word, variants[0]!) : undefined
    if (code) out.set(word, code)
  }
  for (const [word, code] of Object.entries(EXTRA)) out.set(word, code)
  for (const [word, full] of Object.entries(SAME_AS)) out.set(word, out.get(full)!)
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
  const split = lines.filter((l) => l.includes('|')).length
  console.log(`Lexicon: ${lines.length} words, ${guessed} with a guessed vowel group, ${split} said differently in Britain and America`)
}
