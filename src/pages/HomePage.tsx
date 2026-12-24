import { FromPicker } from '../components/FromPicker.tsx'
import { accents, comingSoon, REGIONS } from '../packs/index.ts'
import type { Pack } from '../packs/schema.ts'
import { accentLink, homeLink } from '../router.ts'

export function HomePage({ from }: { from?: Pack }) {
  return (
    <>
      <section className="intro">
        <h1>Learn an accent, one vowel at a time</h1>
        <p className="lead">
          Most of what makes an accent recognisable is in its vowels. Pick an accent to see where
          each vowel sits in the mouth, how to shape it, and how it sounds in a script.
        </p>
      </section>

      <section aria-labelledby="choose">
        <h2 id="choose">Which accent do you want to learn?</h2>
        {REGIONS.map((region) => {
          const ready = accents.filter((a) => a.pack.region === region)
          const later = comingSoon.filter((a) => a.region === region)
          return (
            <section key={region} className="region" aria-labelledby={`region-${region}`}>
              <h3 id={`region-${region}`}>{region}</h3>
              <div>
                {ready.length > 0 && (
                  <ul className="accent-list">
                    {ready.map(({ pack }) => (
                      <li key={pack.id}>
                        <a href={accentLink(pack.id, from?.id)}>
                          <strong>{pack.name}</strong>
                          <span>{pack.tagline}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {later.length > 0 && <p className="later"><span>Coming soon:</span> {later.map((a) => a.name).join(', ')}</p>}
              </div>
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
