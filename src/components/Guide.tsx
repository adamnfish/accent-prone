import type { Gap, Word } from '../phonetics/transcribe.ts'

export type Show = 'both' | 'ipa' | 'simple'

/** Words with their pronunciation underneath. `compare` marks words that differ from the learner's accent, after `level` removes differences of notation. */
export function Guide({ tokens, compare, level = (ipa) => ipa, show = 'both' }: {
  tokens: (Word | Gap)[]; compare?: (Word | Gap)[]; level?: (ipa: string) => string; show?: Show
}) {
  const items: { word: Word; before: string; after: string; changes: boolean }[] = []
  let pending = ''
  tokens.forEach((t, i) => {
    if (t.kind === 'gap') {
      const [close = '', open = ''] = t.text.split(/\s+(?=\S*$)/)
      const last = items.at(-1)
      if (last) { last.after += close.trim(); pending = open } else pending = t.text.trim()
      return
    }
    const other = compare?.[i]
    items.push({ word: t, before: pending, after: '', changes: other?.kind === 'word' && t.status !== 'unknown' && level(other.ipa) !== level(t.ipa) })
    pending = ''
  })
  return (
    <ul className="guide">
      {items.map(({ word, before, after, changes }, i) => (
        <li key={i} className={word.status}>
          <span className="spelling">{before}{changes ? <mark>{word.text}</mark> : word.text}{after}</span>
          {word.status === 'unknown' ? <span className="problem">not found</span> : (
            <>
              {show !== 'simple' && <span className="ipa" lang="und-fonipa">{word.ipa}</span>}
              {show !== 'ipa' && <span className="simple">{word.respell}</span>}
              {word.status === 'approximate' && <span className="problem">check</span>}
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
