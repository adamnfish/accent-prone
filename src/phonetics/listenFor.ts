import type { LexicalSet } from './sets.ts'
import type { Accent, Gap, Word } from './transcribe.ts'

export interface Listening { ipa: string; respell: string; words: string[] }

/**
 * Every word in a sentence that has each focus sound. This goes by sound, not vowel group, because
 * a learner hears "some" and "butter" end the same way in "Some butter", whatever group they're in.
 * Sounds are told apart by the notation on show: some simple spellings cover two phonetic symbols.
 */
export function listenFor(tokens: (Word | Gap)[], focus: LexicalSet[], { vowels }: Pick<Accent, 'vowels'>, by: 'ipa' | 'respell' = 'ipa'): Listening[] {
  // Drop the capital from the start of the sentence, but keep it on "I" and names.
  const first = tokens.find((t) => t.kind === 'word')
  const spoken = tokens.flatMap((t) => (t.kind === 'word' ? t.vowels.map((v) => ({ ...v, word: t === first && !/^I\b/.test(t.text) ? t.text.toLowerCase() : t.text })) : []))
  const sounds = new Map<string, Listening>()
  for (const set of focus) {
    // A vowel can change beside certain consonants, so prefer how this sentence says it.
    const here = spoken.filter((v) => v.set === set)
    for (const { ipa, respell } of here.length ? here : [vowels[set]]) {
      const key = by === 'ipa' ? ipa : respell
      if (!sounds.has(key)) sounds.set(key, { ipa, respell, words: [...new Set(spoken.filter((v) => v[by] === key).map((v) => v.word))] })
    }
  }
  return [...sounds.values()].filter((s) => s.words.length > 0)
}
