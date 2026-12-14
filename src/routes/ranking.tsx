import { createFileRoute } from '@tanstack/react-router'
import { Shell, PageTitle } from '../components/game/Shell'
import { privateHeaders } from '../features/player/functions'
import { loadRanking } from '../features/player/game'
export const Route = createFileRoute('/ranking')({
  loader: () => loadRanking(),
  headers: privateHeaders,
  component: Ranking,
})
function Ranking() {
  const { mine, top, total } = Route.useLoaderData()
  return (
    <Shell active="/ranking">
      <PageTitle label="PLACAR GERAL" title="Ranking" />
      {mine ? (
        <div className="player-banner standing">
          <span className="place">#{mine.position}</span>
          <div>
            <h2>
              Sua posição entre {total} {total === 1 ? 'jogador' : 'jogadores'}
            </h2>
            <p>
              {mine.title} · {mine.completed}{' '}
              {mine.completed === 1 ? 'missão' : 'missões'} · {mine.xp} XP
            </p>
          </div>
        </div>
      ) : (
        <div className="tile">
          <h2>Entre no ranking</h2>
          <p>Conclua sua primeira missão para ganhar uma posição.</p>
          <a href="/mapa">Ir ao mapa →</a>
        </div>
      )}
      <p className="board-note">
        Até 50 jogadores por XP total. Em caso de empate, vale a quantidade de
        missões concluídas. Resultados iguais compartilham a posição.
      </p>
      {top.length > 0 && (
        <table className="leaderboard">
          <thead>
            <tr>
              <th scope="col">Pos.</th>
              <th scope="col">Jogador</th>
              <th scope="col">Missões</th>
              <th scope="col">XP</th>
            </tr>
          </thead>
          <tbody>
            {top.map((s) => (
              <tr key={s.row} data-mine={s.mine}>
                <td>
                  <span className={s.position <= 3 ? 'podium' : ''}>
                    {s.position}º
                  </span>
                </td>
                <th scope="row">
                  {s.name}
                  {s.mine && <span> · Você</span>}
                  <small>{s.title}</small>
                </th>
                <td>{s.completed}</td>
                <td>{s.xp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Shell>
  )
}
