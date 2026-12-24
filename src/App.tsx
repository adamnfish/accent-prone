import { useEffect, useRef } from 'react'
import { AccentPage } from './pages/AccentPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { findAccent } from './packs/index.ts'
import { homeLink, useRoute } from './router.ts'

export function App() {
  const route = useRoute()
  const from = findAccent(route.from)?.pack
  const accent = route.page === 'accent' ? findAccent(route.id) : undefined
  const main = useRef<HTMLElement>(null)
  const place = `${route.page}/${route.id ?? ''}`
  const previous = useRef(place)

  useEffect(() => {
    document.title = accent ? `${accent.pack.name} – Accent Prone` : 'Accent Prone'
    if (previous.current === place) return
    previous.current = place
    window.scrollTo(0, 0)
    main.current?.focus()
  }, [place, accent])

  return (
    <>
      <button type="button" className="skip" onClick={() => main.current?.focus()}>Skip to content</button>
      <header className="site-header">
        <a href={homeLink(from?.id)} className="brand">Accent Prone</a>
      </header>
      <main ref={main} tabIndex={-1}>
        {accent ? <AccentPage key={accent.pack.id} entry={accent} from={from} />
          : route.page === 'home' ? <HomePage from={from} />
            : <section className="intro"><h1>We don't have that page</h1><p><a href={homeLink(from?.id)}>Choose an accent</a></p></section>}
      </main>
      <footer className="site-footer">
        <p>This is an early draft. Its accent notes haven't been checked by native speakers yet.</p>
        <p>
          Pronunciations are built from <a href="https://github.com/cmusphinx/cmudict">CMUdict</a> and <a href="https://github.com/JoseLlarena/Britfone">Britfone</a>
          {' '}(<a href="./licences.txt">licences</a>).
        </p>
      </footer>
    </>
  )
}
