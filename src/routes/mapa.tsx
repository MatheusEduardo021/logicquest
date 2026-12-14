import { createFileRoute } from '@tanstack/react-router'
import { Shell, PageTitle } from '../components/game/Shell'
import {
  loadMap,
  privateHeaders,
  saveMapPosition,
} from '../features/player/functions'
import { useEffect, useRef, useState } from 'react'
export const Route = createFileRoute('/mapa')({
  loader: () => loadMap(),
  headers: privateHeaders,
  component: MapPage,
})
function MapPage() {
  const { language, chapters } = Route.useLoaderData()
  const [error, setError] = useState('')
  const pending = useRef(Promise.resolve())
  useEffect(() => {
    if (/^#nivel-\d+$/.test(location.hash)) {
      const details = document.querySelector<HTMLDetailsElement>(
        location.hash + ' details',
      )
      if (details) details.open = true
    }
  }, [])
  function onVisit(levelNumber: number) {
    if (!language) return
    pending.current = pending.current
      .then(async () => {
        await saveMapPosition({
          data: { languageId: language.id, levelNumber },
        })
        setError('')
      })
      .catch(() =>
        setError(
          'Não foi possível salvar a posição no mapa. Abra o nível novamente.',
        ),
      )
  }
  return (
    <Shell active="/mapa">
      <PageTitle
        label={language?.name.toUpperCase() ?? 'TRILHAS DE ESTUDO'}
        title="Mapa de níveis"
      />
      {!language ? (
        <a className="primary" href="/linguagens">
          Escolher linguagem →
        </a>
      ) : (
        <>
          <p className="map-help">
            Abra um nível para consultar o objetivo. Sua posição fica salva
            nesta trilha.
          </p>
          {error && <p role="alert">{error}</p>}
          <nav className="lang-strip" aria-label="Capítulos">
            {chapters.map((c) => (
              <a key={c.id} href={'#' + c.id}>
                {c.difficulty.name}
              </a>
            ))}
          </nav>
          {chapters.map((c) => (
            <section className="chapter" id={c.id} key={c.id}>
              <div className="section-head">
                <h2>{c.title}</h2>
                <span>{c.difficulty.name}</span>
              </div>
              <ol className="nodes">
                {c.levels.map((l) => (
                  <li
                    data-state={l.status}
                    id={'nivel-' + l.number}
                    key={l.number}
                  >
                    <details
                      onToggle={(event) => {
                        if (event.currentTarget.open) onVisit(l.number)
                      }}
                    >
                      <summary>
                        <b>{String(l.number).padStart(2, '0')}</b> {l.title}
                        <small>{l.status}</small>
                      </summary>
                      <p>{l.objective}</p>
                      {l.status === 'Bloqueado' ? (
                        <p>
                          Conclua os níveis anteriores para abrir esta missão.
                        </p>
                      ) : (
                        l.status !== 'Em preparação' && (
                          <a
                            className="primary"
                            href={'/missao/' + language.id + '/' + l.number}
                          >
                            {l.status === 'Concluído'
                              ? 'Revisar missão'
                              : 'Abrir missão'}{' '}
                            →
                          </a>
                        )
                      )}
                    </details>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </>
      )}
    </Shell>
  )
}
