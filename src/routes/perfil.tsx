import { createFileRoute } from '@tanstack/react-router'
import { Shell, PageTitle } from '../components/game/Shell'
import { loadPlayer, privateHeaders } from '../features/player/functions'
export const Route = createFileRoute('/perfil')({
  loader: () => loadPlayer(),
  headers: privateHeaders,
  component: Profile,
})
function Profile() {
  const p = Route.useLoaderData()
  const studied = p.languages.filter((l) => l.started)
  return (
    <Shell active="/perfil">
      <PageTitle label="PERFIL DO JOGADOR" title={p.profile.displayName} />
      <p>{p.profile.user.email}</p>
      <p className="player-title">
        Nível {p.rank.level} · {p.rank.title}
      </p>
      <div className="stats">
        {[
          [p.amount, 'XP acumulado'],
          [p.attempts, 'Respostas enviadas'],
          [p.days, 'Dias de estudo'],
          [p.best, 'Recorde de dias seguidos'],
          [
            p.attempts ? Math.round((p.success / p.attempts) * 100) + '%' : '—',
            'Taxa de acerto',
          ],
        ].map(([v, k]) => (
          <div key={k}>
            <strong>{v}</strong>
            {k}
          </div>
        ))}
      </div>
      <div className="cards">
        <section className="tile">
          <h2>Linguagens estudadas</h2>
          {studied.length ? (
            studied.map((l) => (
              <div key={l.id} className="track-stats">
                <p>
                  {l.name} · {l.completed}/{p.total}
                </p>
                <progress
                  aria-label={'Progresso em ' + l.name}
                  value={l.completed}
                  max={p.total}
                />
                <small>
                  {l.success} de {l.attempts} envios aprovados
                </small>
              </div>
            ))
          ) : (
            <a href="/linguagens">Escolher primeira linguagem →</a>
          )}
        </section>
        <section className="tile">
          <h2>Conquistas</h2>
          {p.awards.length ? (
            p.awards.map((a) => (
              <p key={a.achievement.id}>
                {a.achievement.name} · {a.achievement.description}
              </p>
            ))
          ) : (
            <p>Nenhuma conquista desbloqueada.</p>
          )}
          <a href="/conquistas">Ver todas as conquistas →</a>
        </section>
      </div>
      <section className="tile">
        <h2>Histórico de desafios</h2>
        {p.history.length ? (
          <ol>
            {p.history.map((h) => (
              <li key={h.id}>
                {h.progress.challenge.language.name} ·{' '}
                {h.progress.challenge.level.title} ·{' '}
                {h.passed ? 'Aprovado' : 'Revisar'} · {h.score} pontos · +
                {h.rewards.reduce((sum, r) => sum + r.amount, 0)} XP ·{' '}
                {new Intl.DateTimeFormat('pt-BR', {
                  timeZone: 'America/Sao_Paulo',
                }).format(h.createdAt)}
              </li>
            ))}
          </ol>
        ) : (
          <p>Suas respostas aparecerão aqui após o primeiro envio.</p>
        )}
        <a href="/historico">Histórico completo e detalhes de XP →</a>
      </section>
    </Shell>
  )
}
