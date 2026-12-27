import { useEffect, useMemo, useState } from 'react'
import type { Pack } from '../packs/schema.ts'
import { spellNumbers } from '../phonetics/numbers.ts'
import { parseLexicon, transcribe, type Lexicon, type Word } from '../phonetics/transcribe.ts'
import { comparable } from '../phonetics/vowels.ts'
import { Guide, type Show } from './Guide.tsx'

let request: Promise<Lexicon> | undefined
const loadLexicon = () => (request ??= fetch('./lexicon.txt').then((r) => {
  if (!r.ok) throw new Error(`Dictionary request failed: ${r.status}`)
  return r.text()
}).then(parseLexicon).catch((e: unknown) => { request = undefined; throw e }))

/** Starts the download early. If it fails, submitting tries again and reports any problem. */
const preloadLexicon = () => { loadLexicon().catch(() => {}) }

const MAX = 5000

export function OwnScript({ pack, from, show }: { pack: Pack; from?: Pack; show: Show }) {
  const [draft, setDraft] = useState('')
  const [text, setText] = useState('')
  const [lexicon, setLexicon] = useState<Lexicon>()
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle')

  const lines = useMemo(() => {
    if (!lexicon) return []
    return spellNumbers(text).split(/\n+/).filter((l) => l.trim()).map((l) => ({ tokens: transcribe(l, pack, lexicon), compare: from && transcribe(l, from, lexicon) }))
  }, [text, lexicon, pack, from])

  const problems = useMemo(() => {
    const found = new Map<string, Word>()
    for (const { tokens } of lines) for (const t of tokens) if (t.kind === 'word' && t.status !== 'known') found.set(t.text.toLowerCase(), t)
    return [...found.values()]
  }, [lines])
  const list = (status: Word['status']) => problems.filter((p) => p.status === status)

  useEffect(() => { if (lexicon) setState('idle') }, [lexicon])

  const edit = (value: string) => {
    // Only the first input starts the download, so a failure isn't retried on every keystroke.
    if (!draft && value) preloadLexicon()
    setDraft(value)
  }

  const submit = async () => {
    setText(draft)
    if (lexicon) return
    setState('loading')
    try { setLexicon(await loadLexicon()) } catch { setState('failed') }
  }

  return (
    <>
      <form className="script" onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <label htmlFor="script-text">Paste in some lines to see how to say them in this accent</label>
        <textarea id="script-text" rows={5} maxLength={MAX} value={draft} onChange={(e) => edit(e.target.value)} aria-describedby="script-hint" />
        <p id="script-hint" className="hint">Up to {MAX.toLocaleString('en-GB')} characters. Your text stays on this device.</p>
        <button type="submit" disabled={!draft.trim() || state === 'loading'}>Show pronunciation</button>
      </form>
      <div role="status" className="script-status">
        {state === 'loading' && <p className="loading"><span className="spinner" aria-hidden="true" />Loading the dictionary…</p>}
        {state === 'failed' && <p>The dictionary didn't load. Check your connection, then try again.</p>}
        {list('unknown').length > 0 && <p>Not in our dictionary: <strong>{list('unknown').map((p) => p.text).join(', ')}</strong>. Try swapping in a word that rhymes.</p>}
      </div>
      {lines.length > 0 && (
        <section aria-label="Your lines with pronunciation" className="script-result">
          {lines.map((l, i) => <Guide key={i} tokens={l.tokens} compare={l.compare} level={from && comparable(from, pack)} show={show} />)}
          {list('approximate').length > 0 && (
            <>
              <h3>Words to check</h3>
              <ul>{list('approximate').map((p) => <li key={p.text}><strong>{p.text}</strong>: {p.why?.toLowerCase()}</li>)}</ul>
            </>
          )}
        </section>
      )}
    </>
  )
}
