import { createFileRoute } from '@tanstack/react-router'
import { Shell, PageTitle } from '../components/game/Shell'
import { Badge } from '../components/game/Badge'
import { loadAwards } from '../features/player/game'
import { privateHeaders } from '../features/player/functions'
import { studyTimeZone } from '../application/rewards'
export const Route = createFileRoute('/conquistas')({
  loader: () => loadAwards(),
  headers: privateHeaders,
  component: Awards,
})
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: studyTimeZone })
function Awards() {
  const awards = Route.useLoaderData()
  const count = awards.filter((a) => a.earned).length
  return (
    <Shell active="/conquistas">
      <PageTitle label="COLEÇÃO DO JOGADOR" title="Conquistas" />
      <div className="collection-progress">
        <span>
          {count} de {awards.length} desbloqueadas
        </span>
        <progress
          aria-label="Conquistas desbloqueadas"
          value={count}
          max={awards.length}
        />
      </div>
      <div className="badges">
        {awards.map((a) => (
          <article key={a.id} className="tile" data-earned={!!a.earned}>
            <header>
              <Badge id={a.id} />
              <div>
                <span>{a.earned ? 'Desbloqueada' : 'Bloqueada'}</span>
                <h2>{a.name}</h2>
              </div>
            </header>
            <p>{a.description}</p>
            <div className="badge-progress">
              <progress aria-label={a.name} max={a.goal} value={a.value} />
              <small>
                {a.earned
                  ? 'Conquistada em ' + date.format(a.earned)
                  : a.value + ' de ' + a.goal}
              </small>
            </div>
          </article>
        ))}
      </div>
      <details className="xp-guide">
        <summary>Como ganhar XP</summary>
        <p>
          Na primeira aprovação de cada missão, você recebe 10, 20, 30 ou 40 XP
          conforme o capítulo. Acertar no primeiro envio rende mais 5 XP.
          Aprender um nível pela primeira vez em qualquer linguagem rende mais 5
          XP.
        </p>
        <p>
          A cada cinco níveis concluídos na mesma trilha você ganha 15 XP.
          Fechar um capítulo vale mais 50 XP e dominar uma linguagem vale mais
          100 XP.
        </p>
        <p>
          Envie ao menos uma resposta por dia para manter sua sequência, mesmo
          que erre. O dia muda à meia-noite no horário de São Paulo. Revisões
          contam como estudo e preservam o XP já conquistado.
        </p>
      </details>
    </Shell>
  )
}
