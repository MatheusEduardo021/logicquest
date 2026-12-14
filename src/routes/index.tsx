import { createFileRoute } from '@tanstack/react-router'
import { loadCatalog, privateHeaders } from '../features/player/functions'
import { useState } from 'react'
import { Shell } from '../components/game/Shell'
export const Route = createFileRoute('/')({
  loader: () => loadCatalog(),
  headers: privateHeaders,
  component: Home,
})
function Home() {
  const { chapters, languages, total, signedIn } = Route.useLoaderData()
  const [selected, setSelected] = useState(0)
  const preview = chapters[selected]
  return (
    <Shell active={signedIn ? '/' : undefined}>
      <section className="cover">
        <div className="cover-text">
          <p className="eyebrow">LÓGICA DE PROGRAMAÇÃO</p>
          <h1>
            Aprenda lógica.
            <br />
            <em>Explore o mapa.</em>
          </h1>
          <p>
            Escolha uma linguagem, explore os objetivos de cada nível e retome
            de onde parou. Cada trilha guarda seu próprio progresso.
          </p>
          <div className="actions">
            <a className="primary" href={signedIn ? '/dashboard' : '/cadastro'}>
              {signedIn ? 'Ir para o painel' : 'Começar a aprender'} →
            </a>
            <a href="#capitulos">Explorar capítulos ↓</a>
          </div>
        </div>
        <figure>
          <img
            src="/vale.png"
            alt="Torre e montanhas à beira de um lago em pixel art."
          />
          <figcaption>
            <div className="map-label">
              Prévia do mapa <span>{total} níveis</span>
            </div>
            <div
              role="group"
              aria-label="Prévia dos capítulos"
              className="map-path"
            >
              {chapters.map((chapter, index) => (
                <button
                  type="button"
                  key={chapter.id}
                  aria-label={chapter.title}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                >
                  {chapter.levels[0]?.number}
                </button>
              ))}
            </div>
            {preview && (
              <p aria-live="polite">
                {preview.title} · {preview.difficulty.name}
              </p>
            )}
          </figcaption>
        </figure>
      </section>
      <section aria-label="Linguagens disponíveis" className="lang-strip">
        {languages.map((l) => (
          <span key={l.id}>{l.name}</span>
        ))}
      </section>
      <section id="capitulos">
        <div className="section-head">
          <h2>Capítulos da jornada</h2>
          <span>{chapters.length} dificuldades</span>
        </div>
        <div className="cards">
          {chapters.map((c) => (
            <article className="tile" key={c.id}>
              <span className="eyebrow">{c.difficulty.name}</span>
              <h3>{c.title}</h3>
              <p>{c.levels[0]?.objective}</p>
              <small>
                Níveis {c.levels[0]?.number}–{c.levels.at(-1)?.number}
              </small>
            </article>
          ))}
        </div>
      </section>
    </Shell>
  )
}
