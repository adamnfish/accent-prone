import { Fragment, useMemo, useRef, useState } from 'react'
import { FromPicker } from '../components/FromPicker.tsx'
import { Guide, type Show } from '../components/Guide.tsx'
import { Listen } from '../components/Listen.tsx'
import { OwnScript } from '../components/OwnScript.tsx'
import { VowelChart } from '../components/VowelChart.tsx'
import { sentenceLexicon, type AccentEntry } from '../packs/index.ts'
import type { Pack } from '../packs/schema.ts'
import { SETS, type LexicalSet } from '../phonetics/sets.ts'
import { listenFor } from '../phonetics/listenFor.ts'
import { transcribe, type Gap, type Word } from '../phonetics/transcribe.ts'
import { comparable, familiarWord, mainChanges, shiftsBetween, type Shift } from '../phonetics/vowels.ts'
import { HOME_LINK } from '../router.ts'

const SECTIONS = [
  ['overview', 'Overview'], ['chart', 'Vowel shift'], ['vowels', 'Vowel sounds'],
  ['consonants', 'Consonants and melody'], ['practice', 'Practice'], ['script', 'Your lines'],
] as const

function Keyword({ set, pack }: { set: LexicalSet; pack: Pack }) {
  return <>{pack.vowels[set].examples[0]}</>
}

/** Simple spellings only make sense within one accent, so a shift gives just the target: "əʊ → oː, say “ohh”". */
function Sound({ ipa, simple, show }: { ipa: string; simple: string; show: Show }) {
  return (
    <>
      {show !== 'simple' && <span className="ipa" lang="und-fonipa">{ipa}</span>}
      {show === 'both' && ', '}
      {show !== 'ipa' && <>say "{simple}"</>}
    </>
  )
}

const list = (words: string[]) => words.map((w, i) => <Fragment key={w}>{i > 0 && (i === words.length - 1 ? ' and ' : ', ')}<strong>{w}</strong></Fragment>)

/** Names the sounds to listen for by the words in the sentence that have them. */
function ListenFor({ tokens, focus, pack, show }: { tokens: (Word | Gap)[]; focus: LexicalSet[]; pack: Pack; show: Show }) {
  return (
    <>
      Listen for:{' '}
      {listenFor(tokens, focus, pack, show === 'simple' ? 'respell' : 'ipa').map(({ ipa, respell, words }, i) => (
        <Fragment key={ipa}>
          {i > 0 && '; '}the{' '}
          {show !== 'ipa' && <>"{respell}"</>}
          {show === 'both' && ' '}
          {show !== 'simple' && <span className="ipa" lang="und-fonipa">/{ipa}/</span>}
          {' '}in {list(words)}
        </Fragment>
      ))}.
    </>
  )
}

function VowelRow({ set, entry, from, shift, show }: { set: LexicalSet; entry: AccentEntry; from?: Pack; shift?: Shift; show: Show }) {
  const { pack, clips } = entry
  const v = pack.vowels[set]
  const familiar = from && shift && familiarWord(from, pack, set)
  return (
    <li>
      <details>
        <summary>
          <span className="keyword"><Keyword set={set} pack={pack} /></span>
          {show !== 'simple' && <span className="ipa" lang="und-fonipa">/{v.ipa}/</span>}
          {show !== 'ipa' && <span className="simple">{v.respell}</span>}
          {from && <span className={shift ? 'change' : 'change same'}>{shift ? 'changes' : 'same as yours'}</span>}
        </summary>
        <div className="vowel-detail">
          <Listen src={clips[`vowel-${set}`]} label={`the vowel in ${v.examples[0]}`} />
          <dl>
            <dt>Mouth shape</dt><dd>{v.shape}</dd>
            {shift && <><dt>From your accent</dt><dd>{sentence(shift.moves)}</dd></>}
            {familiar && <><dt>You already say it</dt><dd>It's the vowel in your word "{familiar}".</dd></>}
            <dt>Practise with</dt><dd>{v.examples.join(', ')}</dd>
            {v.variants.map((x) => <div key={x.note}><dt>Watch out</dt><dd>{x.note}</dd></div>)}
            {v.tip && <><dt>Tip</dt><dd>{v.tip}</dd></>}
          </dl>
        </div>
      </details>
    </li>
  )
}

const sentence = (parts: string[]) => { const s = parts.join('; '); return `${s.charAt(0).toUpperCase()}${s.slice(1)}.` }

export function AccentPage({ entry, from: chosen }: { entry: AccentEntry; from?: Pack }) {
  const { pack, clips } = entry
  const from = chosen?.id === pack.id ? undefined : chosen
  const [show, setShow] = useState<Show>('both')
  const [comparing, setComparing] = useState(true)
  const guideKey = useRef<HTMLDetailsElement>(null)
  const openKey = () => {
    if (!guideKey.current) return
    guideKey.current.open = true
    guideKey.current.scrollIntoView()
    guideKey.current.querySelector('summary')?.focus({ preventScroll: true })
  }
  const howTo = <button type="button" className="link" onClick={openKey}>How to read the pronunciations</button>
  const shifts = useMemo(() => (from ? shiftsBetween(from, pack) : []), [from, pack])
  const shiftOf = new Map(shifts.map((s) => [s.set, s]))
  const read = (text: string, overrides = {}) => transcribe(text, pack, sentenceLexicon, overrides)
  const compare = (text: string) => from && transcribe(text, from, sentenceLexicon)
  const level = from && comparable(from, pack)
  // Several groups can share a spelling. The first is the clearest example: "thought" for "aww", not "force".
  const key = SETS.filter((s, i) => SETS.findIndex((x) => pack.vowels[x].respell === pack.vowels[s].respell) === i)

  return (
    <article>
      <p className="back"><a href={HOME_LINK}><span aria-hidden="true">← </span>All accents</a></p>
      <header className="intro">
        <p className="place">{pack.place}</p>
        <h1>{pack.name}</h1>
        {pack.draftLabel && <p><span className="draft">Draft</span></p>}
        <p className="lead">{pack.tagline}</p>
        {pack.status === 'draft' && <p>This guide is drawn from published descriptions of the accent. If a native speaker sounds different, trust them.</p>}
        <FromPicker from={chosen} />
      </header>

      <nav aria-label="On this page" className="contents">
        <ul>
          {SECTIONS.map(([id, label]) => (
            <li key={id}><button type="button" onClick={() => { const h = document.getElementById(id); h?.scrollIntoView(); h?.focus({ preventScroll: true }) }}>{label}</button></li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="overview">
        <h2 id="overview" tabIndex={-1}>Overview</h2>
        {pack.summary.map((p) => <p key={p}>{p}</p>)}

        <div className="reading">
          <fieldset className="show">
            <legend className="visually-hidden">Show pronunciations as</legend>
            <span aria-hidden="true">Show pronunciations as</span>
            {([['both', 'Both'], ['simple', 'Simple'], ['ipa', 'Phonetic (IPA)']] as const).map(([value, label]) => (
              <label key={value}><input type="radio" name="show" checked={show === value} onChange={() => setShow(value)} /> {label}</label>
            ))}
          </fieldset>
          <details className="key" ref={guideKey}>
            <summary>How to read the pronunciations</summary>
            <p>
              The phonetic version uses the International Phonetic Alphabet, the one you see in dictionaries and on Wikipedia.
              {' '}<a href="https://en.wikipedia.org/wiki/Help:IPA/English">Look up its symbols</a>.
            </p>
            <p>In the simple version, capitals mark the stressed part of a longer word. "dh" is the soft TH in "this", and "th" is the one in "think". "zh" is the middle of "measure". A ’ is a catch in the throat.{pack.rules.softStops && ' "kh" is a raspy K, as in Scottish "loch", and "tss" is a soft, hissing T.'} Vowels are always spelt the same way:</p>
            <ul className="respell-key">{key.map((s) => <li key={s}><strong>{pack.vowels[s].respell}</strong> as in {pack.vowels[s].examples[0]}</li>)}</ul>
            <p>These words are as {pack.name} speakers say them, which may not match how you do.</p>
            <p>Whole lines are shown as they sound in natural speech. Short, unstressed words are often weaker there than when you say them alone.</p>
          </details>
        </div>

        <h3>Find the accent with one line</h3>
        <Guide tokens={read(pack.anchor.text)} show={show} />
        <Listen src={clips.anchor} label="the anchor line" />
        <p>{pack.anchor.why} Say it whenever you feel the accent slipping.</p>

        <h3>Set your mouth</h3>
        <p>Accents have a resting position. Settle into this one before you speak. These are cues to try, so keep whichever ones help you.</p>
        <dl className="posture">
          <div><dt>Where it sits</dt><dd>{pack.posture.placement}</dd></div>
          <div><dt>Jaw</dt><dd>{pack.posture.jaw}</dd></div>
          <div><dt>Lips</dt><dd>{pack.posture.lips}</dd></div>
          <div><dt>Tongue</dt><dd>{pack.posture.tongue}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="chart">
        <h2 id="chart" tabIndex={-1}>Vowel shift</h2>
        <p>This is a side view of the mouth, facing left. Each dot is where the tongue sits for a vowel: left is the front of the mouth, and up is high. Solid arrows are vowels that glide from one place to another.</p>
        {from && (
          <p><label><input type="checkbox" checked={comparing} onChange={(e) => setComparing(e.target.checked)} /> Compare with my accent ({from.name})</label></p>
        )}
        {from && comparing && (
          <p>Moving from {from.name} to {pack.name}. Hollow circles are your vowels now, and dashed arrows show where they need to go. Each red label gives the sound you make now, then the one to aim for. Vowels in black stay as they are.</p>
        )}
        {chosen?.id === pack.id && <p>You chose this as your own accent, so nothing has to move.</p>}
        {!chosen && <p>Choose your own accent at the top of the page to see what has to move.</p>}
        <VowelChart pack={pack} from={comparing ? from : undefined} />
        <p className="hint">Positions are a simplified sketch based on phonetic symbols, not measurements of real speakers.</p>

        {from ? (
          <>
            <h3>What to work on first</h3>
            <ol className="shifts">
              {mainChanges(from, pack).slice(0, 6).map((s) => (
                <li key={s.set}>
                  <strong>{s.sets.map((x) => pack.vowels[x].examples[0]).join(', ')}</strong>{' '}
                  <Sound ipa={`${s.from} → ${s.to}`} simple={pack.vowels[s.set].respell} show={show} />
                  <span>{sentence(s.moves)}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <h3>Start with these vowels</h3>
            <ol className="shifts">
              {pack.signature.map((s) => (
                <li key={s}>
                  <strong><Keyword set={s} pack={pack} /></strong>{' '}
                  <Sound ipa={pack.vowels[s].ipa} simple={pack.vowels[s].respell} show={show} />
                  <span>{pack.vowels[s].shape}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section aria-labelledby="vowels">
        <h2 id="vowels" tabIndex={-1}>Vowel sounds</h2>
        <p>Each word stands for a whole group that shares its vowel. Open one to see how to make the sound.</p>
        <ul className="vowels">
          {SETS.map((set) => <VowelRow key={set} set={set} entry={entry} from={from} shift={shiftOf.get(set)} show={show} />)}
        </ul>
      </section>

      <section aria-labelledby="consonants">
        <h2 id="consonants" tabIndex={-1}>Consonants and melody</h2>
        <dl className="notes">
          {pack.consonants.map((c) => (
            <div key={c.name}><dt>{c.name}</dt><dd>{c.detail} <span className="examples">{c.examples.join(', ')}</span></dd></div>
          ))}
        </dl>
        <h3>Melody and rhythm</h3>
        <ul>{pack.melody.map((m) => <li key={m}>{m}</li>)}</ul>
      </section>

      <section aria-labelledby="practice">
        <h2 id="practice" tabIndex={-1}>Practice</h2>
        {pack.listening.length > 0 && <p>Hear the accent from real speakers: {pack.listening.map((l, i) => <span key={l.url}>{i > 0 && ', '}<a href={l.url}>{l.title}</a></span>)}.</p>}
        <p>{howTo}</p>
        <p>Pronunciations and sounds to listen for are as {pack.name} speakers say them.{from && ' Highlighted words sound different from your own accent.'}</p>
        <ol className="sentences">
          {pack.sentences.map((s) => (
            <li key={s.id}>
              <Guide tokens={read(s.text, s.overrides)} compare={compare(s.text)} level={level} show={show} />
              <Listen src={clips[s.id]} label={`"${s.text}"`} />
              <p className="hint"><ListenFor tokens={read(s.text, s.overrides)} focus={s.focus} pack={pack} show={show} /> {s.note}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="script">
        <h2 id="script" tabIndex={-1}>Your lines</h2>
        <p>{howTo}</p>
        <OwnScript pack={pack} from={from} show={show} />
      </section>

      <section aria-labelledby="sources" className="sources">
        <h2 id="sources">Sources</h2>
        <ul>{pack.sources.map((s) => <li key={s.url}><a href={s.url}>{s.title}</a></li>)}</ul>
      </section>
    </article>
  )
}
