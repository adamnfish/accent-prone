import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildLexicon } from '../../scripts/build-lexicon.ts'
import { loadPacks, PACKS_DIR, parseWith } from '../../scripts/load-packs.ts'
import { packSchema } from '../../src/packs/schema.ts'
import { SETS } from '../../src/phonetics/sets.ts'
import { listenFor } from '../../src/phonetics/listenFor.ts'
import { transcribe } from '../../src/phonetics/transcribe.ts'
import { parseVowel, precise, shiftsBetween } from '../../src/phonetics/vowels.ts'

const packs = loadPacks().map((p) => p.pack)
const lexicon = buildLexicon()

describe.each(packs)('$id pack', (pack) => {
  it('has a chart position for every vowel', () => {
    for (const set of SETS) {
      for (const ipa of [pack.vowels[set].ipa, precise(pack.vowels[set]), ...pack.vowels[set].variants.map((v) => v.ipa)]) {
        expect(() => parseVowel(ipa)).not.toThrow()
      }
    }
  })
  it('can transcribe every word in its sentences', () => {
    for (const { text, overrides } of [...pack.sentences, { text: pack.anchor.text, overrides: {} }]) {
      const bad = transcribe(text, pack, lexicon, overrides).filter((t) => t.kind === 'word' && t.status !== 'known')
      expect(bad, text).toEqual([])
    }
  })
  it('has words to listen for in every sentence, for every focus vowel', () => {
    for (const { text, focus, overrides } of pack.sentences) {
      for (const set of focus) expect(listenFor(transcribe(text, pack, lexicon, overrides), [set], pack), `${set} in "${text}"`).not.toEqual([])
    }
  })
  it('uses each focus vowel in the sentence that claims it', () => {
    for (const { text, focus } of pack.sentences) {
      const ipa = transcribe(text, pack, lexicon).map((t) => (t.kind === 'word' ? t.ipa : ' ')).join('')
      for (const set of focus) {
        const forms = [pack.vowels[set].ipa, ...pack.vowels[set].variants.map((v) => v.ipa)]
        expect(forms.some((f) => ipa.includes(f)), `${set} in "${text}"`).toBe(true)
      }
    }
  })
  it('gives example words that really have the vowel', () => {
    for (const set of SETS) {
      const forms = [pack.vowels[set].ipa, ...pack.vowels[set].variants.map((v) => v.ipa)]
      for (const word of pack.vowels[set].examples) {
        const [t] = transcribe(word, pack, lexicon)
        expect(t?.kind === 'word' && forms.some((f) => t.ipa.includes(f)), `${set}: ${word} → ${t?.kind === 'word' && t.ipa}`).toBe(true)
      }
    }
  })
  it('has no shift from itself', () => expect(shiftsBetween(pack, pack)).toEqual([]))
})

describe('pack validation', () => {
  const source = readFileSync(join(PACKS_DIR, 'leeds/pack.yaml'), 'utf8')
  it('names the file and field when something is missing', () => {
    expect(() => parseWith(packSchema, source.replace(/^tagline:.*$/m, ''), 'packs/x/pack.yaml')).toThrow(/packs\/x\/pack\.yaml[\s\S]*tagline/)
  })
  it('rejects one simple spelling for two sounds', () => {
    expect(() => parseWith(packSchema, source.replace('respell: ayy', 'respell: ee'), 'p')).toThrow(/already stands for/)
  })
})
