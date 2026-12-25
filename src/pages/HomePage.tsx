import { FromPicker } from '../components/FromPicker.tsx'
import { accents, REGIONS } from '../packs/index.ts'
import type { Pack } from '../packs/schema.ts'
import { accentLink, homeLink } from '../router.ts'

export function HomePage({ from }: { from?: Pack }) {
  return (
    <>
      <section className="intro">
        <h1>Learn an accent for your next role</h1>
        <p className="lead">
          Most of what makes an accent recognisable is in its vowels. See where each one sits in the
          mouth and how it differs from your own. Then add consonants, melody and rhythm, and
          practise with your own lines.
        </p>
      </section>

      <section aria-labelledby="choose">
        <h2 id="choose">Which accent do you want to practise?</h2>
        {REGIONS.map((region) => {
          const ready = accents.filter((a) => a.pack.region === region)
          if (!ready.length) return null
          return (
            <section key={region} className="region" aria-labelledby={`region-${region}`}>
              <h3 id={`region-${region}`}>{region}</h3>
              <ul className="accent-list">
                {ready.map(({ pack }) => (
                  <li key={pack.id}>
                    <a href={accentLink(pack.id, from?.id)}>
                      <strong>{pack.name}</strong>
                      <span>{pack.draftLabel && <><span className="draft">Draft</span>{' '}</>}{pack.tagline}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </section>

      <section className="your-accent" aria-labelledby="yours">
        <h2 id="yours">What do you sound like now?</h2>
        <p>This is optional. If one of these is close to your own accent, we'll show what you need to change.</p>
        <FromPicker from={from} link={homeLink} />
      </section>
    </>
  )
}
