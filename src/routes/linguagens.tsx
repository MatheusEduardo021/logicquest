import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Shell, PageTitle } from '../components/game/Shell'
import {
  loadPlayer,
  chooseLanguage,
  privateHeaders,
} from '../features/player/functions'
export const Route = createFileRoute('/linguagens')({
  loader: () => loadPlayer(),
  headers: privateHeaders,
  component: Languages,
})
function Languages() {
  const p = Route.useLoaderData()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function select(id: string) {
    setBusy(true)
    try {
      await chooseLanguage({ data: id })
      location.assign('/mapa')
    } catch {
      setError('Não foi possível salvar a escolha. Tente novamente.')
      setBusy(false)
    }
  }
  return (
    <Shell active="/linguagens">
      <PageTitle label="TRILHAS DE ESTUDO" title="Linguagens" />
      {error && <p role="alert">{error}</p>}
      <div className="cards">
        {p.languages.map((l) => (
          <article key={l.id} className="tile">
            <h2>{l.name}</h2>
            {l.description && <p>{l.description}</p>}
            <progress
              aria-label={'Progresso em ' + l.name}
              value={l.completed}
              max={p.total || 1}
            />
            <small>
              {l.completed} de {p.total} níveis concluídos
            </small>
            {p.profile.selectedLanguage?.id === l.id ? (
              <a className="primary" href="/mapa">
                Abrir trilha atual →
              </a>
            ) : (
              <button
                className="primary"
                disabled={busy}
                onClick={() => select(l.id)}
              >
                Escolher {l.name}
              </button>
            )}
          </article>
        ))}
      </div>
    </Shell>
  )
}
