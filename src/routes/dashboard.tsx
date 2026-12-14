import { createFileRoute } from '@tanstack/react-router'
import { Shell, PageTitle } from '../components/game/Shell'
import { loadPlayer, privateHeaders } from '../features/player/functions'
export const Route = createFileRoute('/dashboard')({
  loader: () => loadPlayer(),
  headers: privateHeaders,
  component: Dashboard,
})
function Dashboard() {
  const p = Route.useLoaderData()
  const selected = p.profile.selectedLanguage
  return (
    <Shell active="/dashboard">
      <PageTitle label="PAINEL DO JOGADOR" title={p.profile.displayName} />
      <div className="player-banner">
        <span className="avatar" aria-label="Avatar">
          {p.profile.displayName.slice(0, 2).toUpperCase()}
        </span>
        <div>
          <strong>
            Nível {p.rank.level} · {p.amount} XP
          </strong>
          <span className="player-title">{p.rank.title}</span>
          <progress
            aria-label="Experiência para o próximo nível"
            max={p.rank.span}
            value={p.rank.current}
          />
          <small>{p.rank.remaining} XP para o próximo nível</small>
        </div>
      </div>
      <div className="stats">
        {[
          [p.completed, 'Desafios concluídos'],
          [p.awards.length, 'Conquistas'],
          [p.streak, 'Dias seguidos de estudo'],
        ].map(([v, k]) => (
          <div key={k}>
            <strong>{v}</strong>
            {k}
          </div>
        ))}
      </div>
      <div className="cards quest-summary">
        <section className="tile">
          <p className="eyebrow">TRILHA ATUAL</p>
          <h2>{selected?.name ?? 'Escolha sua primeira linguagem'}</h2>
          <p>
            {p.last
              ? 'Último nível acessado: ' + p.last.title
              : selected
                ? 'Consulte os objetivos da sua trilha no mapa.'
                : 'Seu progresso será salvo separadamente em cada trilha.'}
          </p>
          <a
            className="primary"
            href={
              selected
                ? '/mapa' + (p.last ? '#nivel-' + p.last.number : '')
                : '/linguagens'
            }
          >
            {selected
              ? p.last
                ? 'Continuar no mapa'
                : 'Abrir mapa'
              : 'Escolher linguagem'}{' '}
            →
          </a>
        </section>
        <section className="tile">
          <p className="eyebrow">CONQUISTAS</p>
          <h2>{p.awards[0]?.achievement.name ?? 'Primeira vitória'}</h2>
          <p>
            {p.awards[0]?.achievement.description ??
              'Complete sua primeira missão para ganhar XP e uma insígnia.'}
          </p>
          <a href="/conquistas">Ver todas as conquistas →</a>
        </section>
      </div>
    </Shell>
  )
}
