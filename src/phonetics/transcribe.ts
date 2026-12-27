import type { Pack } from '../packs/schema.ts'
import { findListed } from './inflections.ts'
import { CODE, R_SETS, SET_OF, SOFT_YOD, WEAK_KIT, WHAT, isVowelCode, type LexicalSet } from './sets.ts'

export type Lexicon = ReadonlyMap<string, string>
export type Accent = Pick<Pack, 'vowels' | 'rules' | 'exceptions'>
export type Status = 'known' | 'approximate' | 'unknown'
export interface Word { kind: 'word'; text: string; ipa: string; respell: string; status: Status; why?: string; vowels: VowelSound[] }
/** One vowel in a word, as it's said there. Empty for words we can't look up or that a pack spells out itself. */
export interface VowelSound { set: LexicalSet; ipa: string; respell: string }
export interface Gap { kind: 'gap'; text: string }
export type Overrides = Pack['sentences'][number]['overrides']

/** Unstressed forms used when these words aren't last in the sentence. */
const WEAK_FORMS: Record<string, string> = {
  the: 'ð2', a: '2', an: '2n', and: '2nd', of: '2v', to: 't2', for: 'fZr', from: 'fr2m',
  at: '2t', as: '2z', was: 'w2z', than: 'ð2n', them: 'ð2m', some: 's2m', are: 'Zr', were: 'wZr',
  can: 'k2n', but: 'b2t',
}
const WEAK_BEFORE_VOWEL: Record<string, string> = { the: 'ðY', to: 'tO' }
const TWO_WAYS = new Set('read lead live wind tear bow row close use record present object minute wound tears lives bass sow content desert refuse produce project st'.split(' '))

/** Words that mean something else after an apostrophe: "'cause" is "because", and "'ere" is "here". */
const CLIPPED: Record<string, string> = { cause: "k'1z", em: '2m', ere: "'Sr", im: "'Am" }
/** Abbreviations whose full stop isn't a pause. */
const ABBREVIATIONS = new Set(['dr', 'mr', 'mrs', 'ms', 'st', 'prof'])

export function parseLexicon(source: string): Map<string, string> {
  return new Map(source.split('\n').map((l) => l.split('\t') as [string, string]))
}

interface Phone { vowel?: LexicalSet; raw: string; ipa: string; respell: string; stress: string; word: number; text?: string; spelling?: string[] }

const RESPELL: Record<string, string> = {
  θ: 'th', ð: 'dh', ʃ: 'sh', ʒ: 'zh', ʧ: 'ch', ʤ: 'j', ŋ: 'ng', j: 'y', ɾ: 'd', ʔ: '’', x: 'kh', 'θ̠': 'tss', r: 'r',
}
const IPA: Record<string, string> = { r: 'ɹ', g: 'ɡ', ʧ: 'tʃ', ʤ: 'dʒ' }
const VOICELESS = new Set([...'ptkfθsʃʧʔ'])
const VOICED_FRICATIVES = new Set([...'vðzʒ'])

/** Some entries hold two versions, "british|american", because the stress differs. */
function entry(word: string, lexicon: Lexicon, american: boolean): string | undefined {
  const [first, second] = lexicon.get(word)?.split('|') ?? []
  if (!american || second === undefined) return first
  return first!.startsWith('?') ? `?${second}` : second
}

function lookUp(word: string, lexicon: Lexicon, american: boolean): string | undefined {
  const direct = entry(word, lexicon, american)
  if (direct !== undefined) return direct
  if (word.endsWith("in'")) return entry(word.slice(0, -1) + 'g', lexicon, american)
  const contraction = word.match(/^(.+)'(ve|d|ll)$/)
  if (contraction) {
    const base = lookUp(contraction[1]!, lexicon, american)
    if (!base) return undefined
    const afterVowel = isVowelCode(base.at(-1))
    if (contraction[2] === 'd') return base + (/[td]$/.test(base) ? `${WEAK_KIT}d` : 'd')
    return base + (afterVowel ? '' : CODE.commA) + (contraction[2] === 've' ? 'v' : 'l')
  }
  const inflected = lookUpStem(word, lexicon, american)
  if (inflected) return inflected
  const possessive = word.match(/^(.+)'s?$/)?.[1]
  const base = possessive && entry(possessive, lexicon, american)
  if (!base) return undefined
  if (!word.endsWith('s')) return base
  return plural(base)
}

const plural = (base: string) => base + (/[szʃʒʧʤ]$/.test(base) ? `${WEAK_KIT}z` : /[ptkfθ]$/.test(base) ? 's' : 'z')

/** Regular forms the dictionaries leave out, such as "tunics" from "tunic". */
function lookUpStem(word: string, lexicon: Lexicon, american: boolean): string | undefined {
  const [, stem, ending] = word.match(/^([a-z]{3,}?)(ing|ed|es|s)$/) ?? []
  if (!stem || (ending === 's' && stem.endsWith('s'))) return undefined
  const stems = ending === 's' ? [stem] : [`${stem}e`, stem, ...(ending !== 'es' && stem.at(-1) === stem.at(-2) ? [stem.slice(0, -1)] : [])]
  const base = stems.map((s) => entry(s, lexicon, american)).find((code) => code !== undefined)
  if (!base) return undefined
  if (ending === 'ing') return `${base}${CODE.KIT}ŋ`
  if (ending === 'ed') return base + (/[td]$/.test(base) ? `${WEAK_KIT}d` : /[pkfθsʃʧ]$/.test(base) ? 't' : 'd')
  return plural(base)
}

function toPhones(code: string, word: number, { rules }: Accent): Phone[] {
  const out: Phone[] = []
  let stress = ''
  for (const c of code) {
    if (c === "'" || c === ',') { stress = c; continue }
    if (c === SOFT_YOD) {
      if (!rules.yodDropping) out.push({ raw: 'j', ipa: '', respell: '', stress: '', word })
      continue
    }
    if (!isVowelCode(c)) { out.push({ raw: c, ipa: '', respell: '', stress: '', word }); continue }
    const vowel: LexicalSet = c === WEAK_KIT ? (rules.weakVowelMerger ? 'commA' : 'KIT')
      : c === WHAT ? (rules.americanWords ? 'STRUT' : 'LOT') : SET_OF[c]!
    out.push({ vowel, raw: c, ipa: '', respell: '', stress, word })
    stress = ''
  }
  return out
}

/**
 * Notes which letters could spell each vowel. When silent letters or merged vowels make the
 * counts differ, a vowel gets every group of letters it could line up with. A vowel that comes
 * before R prefers letters before an R, so "nurse" is spelt with a U and not an E.
 */
function addSpelling(phones: Phone[], text: string): Phone[] {
  const groups = [...text.replace(/(?<=[aeiouwy])ing(?=s?$)/, '|ing').matchAll(/([aeiou]+[wy]*|y)(r?)/g)]
  const letters = groups.map((g) => g[1]!)
  const spare = letters.length - phones.filter((p) => p.vowel).length
  let k = -1
  return phones.map((p) => {
    if (!p.vowel) return p
    k++
    const [from, to] = [Math.max(0, k + Math.min(0, spare)), k + Math.max(0, spare) + 1]
    const beforeR = R_SETS.has(p.vowel) ? groups.slice(from, to).filter((g) => g[2]).map((g) => g[1]!) : []
    return { ...p, text, spelling: beforeR.length ? beforeR : letters.slice(from, to) }
  })
}

function applyRules(input: Phone[], { vowels, rules }: Accent): Phone[] {
  // American vowels before R + vowel: hurry → NURSE, orange → NORTH, marry/very → SQUARE.
  if (rules.americanWords) {
    input.forEach((p, i) => {
      if (!p.vowel || input[i + 1]?.raw !== 'r' || input[i + 1]?.word !== p.word) return
      const merged: Partial<Record<LexicalSet, LexicalSet>> = { STRUT: 'NURSE', CLOTH: 'NORTH', DRESS: 'SQUARE', TRAP: 'SQUARE', KIT: 'NEAR' }
      p.vowel = merged[p.vowel] ?? p.vowel
    })
  }
  const out: Phone[] = []
  input.forEach((p, i) => {
    // A silent R doesn't separate a consonant from its vowel: "work" behaves like "walk".
    const silentR = !rules.pronouncedR && input[i - 1]?.raw === 'r' && input[i - 2]?.vowel !== undefined && !p.vowel
    const prev = input[silentR ? i - 2 : i - 1]
    const next = input[i + 1]
    const sameWord = next?.word === p.word
    if (p.vowel) {
      const v = vowels[p.vowel]
      // "Tied" keeps the vowel of "tie", because its D is an ending. "Tide" has a D of its own.
      const beforeEnding = next?.raw === 'd' && input[i + 2]?.word !== p.word && /([iy]|gh|ye)ed$/.test(p.text ?? '')
      const variant = v.variants.find(({ before, spelt, except }) => !findListed(p.text ?? '', (w) => except.includes(w)) && (spelt
        ? spelt.some((s) => p.spelling?.some((letters) => letters.includes(s)))
        // "The" always runs into the next word, as in "the area".
        : before === 'vowel' ? (sameWord || p.text === 'the') && next?.vowel !== undefined
        : before === 'open' ? !sameWord || beforeEnding || next?.vowel !== undefined || next?.raw === 'r' || VOICED_FRICATIVES.has(next?.raw ?? '')
        : sameWord && next !== undefined && (before === 'nasal' ? next.raw === 'm' || next.raw === 'n' : before === 'voiceless' ? VOICELESS.has(next.raw) : next.raw === before)))
      out.push({ ...p, ipa: variant?.ipa ?? v.ipa, respell: variant?.respell ?? v.respell })
      return
    }
    let raw = p.raw
    if (raw === 'r') {
      const afterRVowel = prev?.vowel !== undefined && R_SETS.has(prev.vowel)
      if (rules.pronouncedR ? afterRVowel : prev?.vowel !== undefined && !next?.vowel) return
    }
    if (raw === 'h' && rules.hDropping) return
    if (raw === 't') {
      const afterVowel = prev?.vowel !== undefined || (prev?.raw === 'r' && rules.pronouncedR)
      const weakNext = next?.vowel !== undefined && next.stress === ''
      if (rules.tFlapping && afterVowel && weakNext && prev?.word === p.word) raw = 'ɾ'
      else if (afterVowel && prev?.word === p.word) {
        if (rules.glottalT !== 'none' && !sameWord && !next?.vowel) raw = 'ʔ'
        if (rules.glottalT === 'widespread' && (!sameWord || weakNext || (next && !next.vowel && !'rjwʃ'.includes(next.raw)))) raw = 'ʔ'
      }
    }
    if (raw === 'd' && rules.tFlapping && prev?.vowel && next?.vowel && next.stress === '' && prev.word === p.word) raw = 'ɾ'
    if (raw === 'ŋ' && rules.gDropping && !sameWord && prev?.vowel === 'KIT' && prev.stress === '') raw = 'n'
    if (rules.softStops && (raw === 'k' || raw === 't') && prev?.vowel && prev.word === p.word && prev.stress !== ''
      && (!sameWord || (next?.vowel !== undefined && next.stress === ''))) raw = raw === 'k' ? 'x' : 'θ̠'
    // "singer" and "sings" keep the G of "sing". "Finger" already has one, and "length" has none.
    const keepsG = !sameWord || (prev?.stress !== '' && next?.raw !== 'g' && !VOICELESS.has(next?.raw ?? ''))
    if (raw === 'ŋ' && rules.hardNG && keepsG) {
      out.push({ ...p, raw, ipa: 'ŋ', respell: 'ng' }, { ...p, raw: 'g', ipa: 'ɡ', respell: 'g' })
      return
    }
    if (rules.thFronting) {
      if (raw === 'θ') raw = 'f'
      if (raw === 'ð' && prev?.word === p.word) raw = 'v'
    }
    if (raw === 'l' && rules.lVocalisation && !next?.vowel) {
      out.push({ ...p, raw: 'w', ipa: 'o', respell: 'w' })
      return
    }
    out.push({ ...p, raw, ipa: IPA[raw] ?? raw, respell: RESPELL[raw] ?? raw })
  })
  return out
}

const ONSETS = new Set(('p b t d k ɡ g f v θ ð s z ʃ ʒ ʧ ʤ m n l r w j h ɾ ʔ x θ̠ pr br tr dr kr gr fr θr ʃr pl bl kl gl fl sl sp st sk sm sn sw tw dw kw gw θw '
  + 'pj bj tj dj kj gj fj vj mj nj hj sj lj spr str skr spl skw stj spj skj').split(' '))

/** Splits a word into syllables, giving each vowel as many preceding consonants as English allows. */
function syllables(phones: Phone[]): Phone[][] {
  const vowelsAt = phones.flatMap((p, i) => (p.vowel ? [i] : []))
  if (vowelsAt.length < 2) return [phones]
  const starts = [0]
  for (let k = 1; k < vowelsAt.length; k++) {
    let start = vowelsAt[k]!
    while (start - 1 > vowelsAt[k - 1]! && ONSETS.has(phones.slice(start - 1, vowelsAt[k]).map((p) => p.raw).join(''))) start--
    starts.push(start)
  }
  return starts.map((s, i) => phones.slice(s, starts[i + 1]))
}

function render(phones: Phone[]) {
  const syl = syllables(phones)
  if (syl.length === 1) return { ipa: phones.map((p) => p.ipa).join(''), respell: phones.map((p) => p.respell).join('') }
  const stressOf = (s: Phone[]) => s.find((p) => p.vowel)?.stress
  return {
    ipa: syl.map((s) => (stressOf(s) === "'" ? 'ˈ' : stressOf(s) === ',' ? 'ˌ' : '') + s.map((p) => p.ipa).join('')).join(''),
    respell: syl.map((s) => { const t = s.map((p) => p.respell).join(''); return stressOf(s) === "'" ? t.toUpperCase() : t }).join('-'),
  }
}

/** Transcribes connected text, so words can affect their neighbours (as in "far away"). */
export function transcribe(text: string, accent: Accent, lexicon: Lexicon, overrides: Overrides = {}): (Word | Gap)[] {
  const tokens = text.replace(/[‘’]/g, "'").split(/([\p{L}\p{N}]+(?:'[\p{L}]+)*(?:(?<=in)')?)/u).filter((t) => t !== '')
  const isWord = (t: string | undefined) => t !== undefined && /[\p{L}\p{N}]/u.test(t)
  const codes = tokens.map((t, i) => {
    if (!isWord(t)) return undefined
    const clipped = tokens[i - 1]?.endsWith("'") && !tokens[i + 1]?.startsWith("'") ? CLIPPED[t.toLowerCase()] : undefined
    return clipped ?? lookUp(t.toLowerCase(), lexicon, accent.rules.americanWords)
  })

  // A phrase is a run of known words with only spaces between them.
  const phrases: number[][] = [[]]
  tokens.forEach((t, i) => {
    if (codes[i] !== undefined) phrases.at(-1)!.push(i)
    else if (isWord(t) || /[^ \t'"-]/.test(ABBREVIATIONS.has(tokens[i - 1]?.toLowerCase() ?? '') ? t.replace(/^\.(?= )/, '') : t)) phrases.push([])
  })

  const rendered = new Map<number, Pick<Word, 'ipa' | 'respell' | 'vowels'>>()
  for (const phrase of phrases) {
    const phones = phrase.flatMap((i, k) => {
      const word = tokens[i]!.toLowerCase()
      const following = codes[phrase[k + 1] ?? -1]?.replace(/^[?]?[',]?/, '')
      const weak = following === undefined ? undefined
        : (isVowelCode(following[0]) && WEAK_BEFORE_VOWEL[word]) || WEAK_FORMS[word]
      const listed = findListed(word, (w) => Object.hasOwn(accent.exceptions, w))
      const moved = listed && accent.exceptions[listed]
      const code = (weak ?? codes[i]!).replace('?', '')
      return addSpelling(toPhones(moved && !weak ? code.replace(/'[A-Z012]/, `'${CODE[moved]}`) : code, i, accent), word)
    })
    const done = applyRules(phones, accent)
    for (const i of phrase) {
      const own = done.filter((p) => p.word === i)
      const vowels = own.flatMap(({ vowel, ipa, respell }) => (vowel ? [{ set: vowel, ipa, respell }] : []))
      rendered.set(i, { ...render(own), vowels })
    }
  }

  return tokens.map((t, i): Word | Gap => {
    if (!isWord(t)) return { kind: 'gap', text: t }
    const word = t.toLowerCase()
    const override = overrides[word]
    if (override) return { kind: 'word', text: t, ...override, vowels: [], status: 'known' }
    const sound = rendered.get(i)
    if (!sound) return { kind: 'word', text: t, ipa: '', respell: '', vowels: [], status: 'unknown', why: 'Not in our dictionary' }
    if (TWO_WAYS.has(word)) return { kind: 'word', text: t, ...sound, status: 'approximate', why: 'Can be said two ways, depending on meaning' }
    if (codes[i]!.startsWith('?') && !WEAK_FORMS[word]) return { kind: 'word', text: t, ...sound, status: 'approximate', why: 'We had to guess the vowel group' }
    return { kind: 'word', text: t, ...sound, status: 'known' }
  })
}

