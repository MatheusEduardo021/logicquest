import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Shell, PageTitle } from '../../components/game/Shell'
import { RewardNotice } from '../../components/game/RewardNotice'
import { begin, check, type fetchLesson } from './functions'
import type { LessonKey } from './validation'
import { Workspace } from './Workspace'
import { supported } from '../../application/execution'
type Lesson = NonNullable<Awaited<ReturnType<typeof fetchLesson>>>
type Result = Awaited<ReturnType<typeof check>>
export function Mission({
  scope,
  lesson,
}: {
  scope: LessonKey
  lesson: Lesson
}) {
  const [token, setToken] = useState('')
  const [editing, setEditing] = useState(false)
  const [completed, setCompleted] = useState(lesson.completed)
  const [opened, setOpened] = useState(false)
  const mode = supported.find((id) => id === scope.languageId)
  const [hintCount, setHintCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result>(null)
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null)
  const { languageId, levelNumber } = scope
  useEffect(() => {
    let active = true
    begin({ data: { languageId, levelNumber } })
      .then((ok) => {
        if (active && !ok) location.replace('/mapa')
      })
      .catch(() => {
        if (active)
          setError('Falha ao registrar a visita. Recarregue a página.')
      })
    return () => {
      active = false
    }
  }, [languageId, levelNumber])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const answers: [string, string] = [
      String(form.get('case0')).trim(),
      String(form.get('case1')).trim(),
    ]
    if (!token || answers.some((value) => !value)) {
      setError('Escolha uma opção e preencha os dois resultados.')
      return
    }
    const fingerprint = JSON.stringify([token, ...answers])
    if (attempt.current?.fingerprint !== fingerprint)
      attempt.current = { fingerprint, id: crypto.randomUUID() }
    setBusy(true)
    setError('')
    try {
      const response = await check({
        data: { ...scope, token, answers, attemptId: attempt.current.id },
      })
      if (!response) {
        location.replace('/mapa')
        return
      }
      setResult(response)
      if (response.feedback.passed) setCompleted(true)
      attempt.current = null
    } catch {
      setError(
        'Falha ao confirmar a resposta. Confira a conexão e tente enviar novamente.',
      )
    } finally {
      setBusy(false)
    }
  }
  const feedback = result?.feedback
  return (
    <Shell active="/mapa">
      <div className="lesson">
        <a className="back" href={'/mapa#nivel-' + levelNumber}>
          ← Voltar ao mapa
        </a>
        <PageTitle
          label={
            lesson.language +
            ' · Nível ' +
            levelNumber +
            (lesson.completed ? ' · Revisão' : '')
          }
          title={lesson.level.title}
        />
        {lesson.inputFormat && mode && (
          <div
            className="mode-switch"
            role="group"
            aria-label="Modo de resolução"
          >
            <button aria-pressed={!editing} onClick={() => setEditing(false)}>
              Exercício guiado
            </button>
            <button
              aria-pressed={editing}
              onClick={() => {
                setOpened(true)
                setEditing(true)
              }}
            >
              Editor de código
            </button>
          </div>
        )}
        <div className="lesson-grid" data-editor={editing}>
          <aside className="tile">
            <span className="eyebrow">
              {completed
                ? 'Revisão · XP já recebido'
                : lesson.xp + ' XP + bônus'}
            </span>
            <h2>{lesson.level.objective}</h2>
            <p>{lesson.theory}</p>
            <h3>Exemplo</h3>
            <p>{lesson.example}</p>
            {lesson.hints.slice(0, hintCount).map((hint, i) => (
              <p key={hint} className="clue">
                <strong>Dica {i + 1}</strong> · {hint}
              </p>
            ))}
            {hintCount < lesson.hints.length && (
              <button
                type="button"
                className="hint"
                onClick={() => setHintCount((n) => n + 1)}
              >
                Mostrar dica {hintCount + 1} de {lesson.hints.length}
              </button>
            )}
          </aside>
          {opened && mode && (
            <div className="program-host" hidden={!editing}>
              <Workspace
                lesson={lesson}
                languageId={mode}
                onComplete={() => setCompleted(true)}
              />
            </div>
          )}
          <form
            hidden={editing}
            className="tile"
            onSubmit={submit}
            onChange={() => {
              setResult(null)
              setError('')
            }}
          >
            <fieldset disabled={busy || feedback?.passed}>
              <legend>Complete o trecho em {lesson.language}</legend>
              <pre>
                <code>
                  {lesson.code.split('____')[0]}
                  <mark>{token || '____'}</mark>
                  {lesson.code.split('____')[1]}
                </code>
              </pre>
              <div className="answers">
                {lesson.options.map((option) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="token"
                      value={option}
                      required
                      checked={token === option}
                      onChange={() => setToken(option)}
                    />
                    <code>{option}</code>
                  </label>
                ))}
              </div>
              {feedback && !feedback.correctToken && (
                <p className="retry">
                  Revise a lacuna em {lesson.language}. {lesson.hints[1]}
                </p>
              )}
              <h2>Teste seu raciocínio</h2>
              <p>{lesson.prompt}</p>
              {lesson.inputs.map((input, i) => (
                <label key={i} className="prediction">
                  Caso {i + 1} · {input}
                  <input
                    name={'case' + i}
                    required
                    maxLength={128}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Resultado"
                    aria-invalid={feedback ? !feedback.cases[i] : undefined}
                  />
                  {feedback && (
                    <small>
                      {feedback.cases[i]
                        ? 'Correto'
                        : 'Recalcule este caso usando o exemplo.'}
                    </small>
                  )}
                </label>
              ))}
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <div role="status">
              <RewardNotice reward={result?.reward} />
              {feedback && (
                <strong>Pontuação da tentativa · {feedback.score}/100</strong>
              )}
              {feedback &&
                (feedback.passed ? (
                  <>
                    <h2>Missão concluída!</h2>
                    <p>
                      {levelNumber === 100
                        ? 'Você concluiu os 100 níveis de ' +
                          lesson.language +
                          '!'
                        : 'Você completou o trecho e acertou os dois casos.'}
                    </p>
                  </>
                ) : (
                  <p>
                    {feedback.correctToken
                      ? 'Trecho correto. '
                      : 'Reveja o trecho. '}
                    {feedback.cases.filter(Boolean).length} de 2 casos corretos.{' '}
                    {lesson.hints[0]}
                  </p>
                ))}
            </div>
            {feedback?.passed ? (
              <a
                className="primary"
                href={
                  result?.next
                    ? '/missao/' + languageId + '/' + result.next
                    : '/mapa'
                }
              >
                {result?.next ? 'Próxima missão →' : 'Voltar ao mapa'}
              </a>
            ) : (
              <button className="primary" disabled={busy}>
                {busy ? 'Verificando…' : 'Verificar resposta'}
              </button>
            )}
          </form>
        </div>
      </div>
    </Shell>
  )
}
