import { createFileRoute } from '@tanstack/react-router'
import { Shell, PageTitle } from '../components/game/Shell'
import { privateHeaders } from '../features/player/functions'
import { loadActivity, pageNumber } from '../features/player/game'
import { rewardName, studyTimeZone } from '../application/rewards'
export const Route = createFileRoute('/historico')({
  validateSearch: (search) => ({ pagina: pageNumber.parse(search.pagina) }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadActivity({ data: deps.pagina }),
  headers: privateHeaders,
  component: History,
})
const date = new Intl.DateTimeFormat('pt-BR', {
  timeZone: studyTimeZone,
  dateStyle: 'short',
  timeStyle: 'short',
})
function History() {
  const { rows, current, pages, total } = Route.useLoaderData()
  return (
    <Shell active="/perfil">
      <PageTitle label="ATIVIDADE DO JOGADOR" title="Histórico" />
      <a className="back" href="/perfil">
        ← Voltar ao perfil
      </a>
      <div className="history">
        {rows.map((row) => (
          <article className="tile" key={row.id}>
            <header>
              <p>
                {date.format(row.createdAt)} · {row.language} · {row.mode}
              </p>
              <strong>
                {row.passed ? 'Aprovado' : 'Revisar'} · {row.score} pontos
              </strong>
            </header>
            <h2>
              {row.levelNumber} · {row.title}
            </h2>
            {row.xp > 0 ? (
              <p>
                <strong>+{row.xp} XP</strong> ·{' '}
                {row.rewards
                  .map((r) => rewardName(r.eventKey) + ' +' + r.amount)
                  .join(' · ')}
              </p>
            ) : (
              <p>
                {row.passed
                  ? 'Revisão concluída. O XP desta missão já foi concedido.'
                  : 'Tente novamente. Seu XP foi preservado.'}
              </p>
            )}
          </article>
        ))}
      </div>
      {total === 0 ? (
        <p>Envie uma resposta para iniciar seu histórico.</p>
      ) : (
        <nav className="pages" aria-label="Páginas de atividade">
          {current > 1 && (
            <a href={'/historico?pagina=' + (current - 1)}>← Anterior</a>
          )}
          <span>
            Página {current} de {pages} · {total}{' '}
            {total === 1 ? 'envio' : 'envios'}
          </span>
          {current < pages && (
            <a href={'/historico?pagina=' + (current + 1)}>Próxima →</a>
          )}
        </nav>
      )}
    </Shell>
  )
}
