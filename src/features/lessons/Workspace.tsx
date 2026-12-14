import { useState, useCallback, lazy, Suspense, useRef } from 'react'
import { execute, type fetchLesson } from './functions'
import type { Execution, LanguageId } from '../../application/execution'
import { templates } from './templates'
import { RewardNotice } from '../../components/game/RewardNotice'

const SourceEditor = lazy(() => import('./SourceEditor'))
type Response = Awaited<ReturnType<typeof execute>>
type Lesson = NonNullable<Awaited<ReturnType<typeof fetchLesson>>>
function Output({ result }: { result: Execution }) {
  const labels = {
    ok: 'Saída do programa',
    runtime: 'Erro de execução',
    compilation: 'Erro de compilação',
    limit: 'Limite excedido',
  }
  return (
    <>
      <strong>{labels[result.status]}</strong>
      {(result.stdout || result.status === 'ok') && (
        <pre>{result.stdout.trim() ? result.stdout : '(sem saída)'}</pre>
      )}
      {result.diagnostic && (
        <pre className="diagnostic">{result.diagnostic}</pre>
      )}
    </>
  )
}
export function Workspace({
  lesson,
  languageId,
  onComplete,
}: {
  lesson: Lesson
  onComplete: () => void
  languageId: LanguageId
}) {
  const [source, setSource] = useState(templates[languageId])
  const [stdin, setInput] = useState(lesson.examples[0] ?? '')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Response | null>(null)
  const [failure, setFailure] = useState('')
  const current = useRef<string | null>(null)
  const update = useCallback((value: string) => {
    setSource(value)
    setResult(null)
    setFailure('')
    current.current = null
  }, [])
  function changeInput(value: string) {
    setInput(value)
    setResult(null)
    setFailure('')
  }
  const levelNumber = lesson.level.number
  const feedback = result && 'feedback' in result ? result.feedback : null
  const run = result && 'run' in result ? result.run : null
  const first = feedback?.results.find(
    (item) => !item.hidden && !item.passed && item.diagnostic,
  )
  const diagnostic =
    run?.diagnostic || (first && !first.hidden ? first.diagnostic : '')
  async function send(action: 'run' | 'submit') {
    if (busy || !consent) return
    if (!source.trim() || source.length > 16000) {
      setFailure('Escreva um programa de até 16.000 caracteres.')
      return
    }
    setFailure('')
    setResult(null)
    setBusy(true)
    current.current ??= crypto.randomUUID()
    try {
      const response = await execute({
        data: {
          action,
          source,
          stdin: action === 'run' ? stdin : '',
          languageId,
          levelNumber,
          attemptId: current.current,
          consent: true,
          provider: lesson.provider,
        },
      })
      if (response.error) setFailure(response.error)
      else {
        setResult(response)
        if ('feedback' in response && response.feedback?.passed) onComplete()
      }
      current.current = null
    } catch {
      setFailure(
        'Não foi possível confirmar a execução. Confira a conexão e tente de novo.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="tile programming" aria-label="Laboratório de código">
      <div className="editor-bar">
        <h2>{lesson.language} · Editor</h2>
        <div>
          <button className="hint" disabled={busy} onClick={() => update('')}>
            Limpar
          </button>
          <button
            className="hint"
            disabled={busy}
            onClick={() => update(templates[languageId])}
          >
            Restaurar modelo
          </button>
        </div>
      </div>
      <p>{lesson.prompt}</p>
      <div className="spec">
        <strong>Entrada</strong> · {lesson.inputFormat} Leia uma linha e imprima
        apenas o resultado.
      </div>
      <div className="runtime">
        Ambiente · {lesson.runtime} · 3 s de CPU · 256 MiB
      </div>
      <Suspense fallback={<p>Carregando editor…</p>}>
        <SourceEditor
          language={languageId}
          value={source}
          onChange={update}
          error={diagnostic}
          disabled={busy}
        />
      </Suspense>
      <div className="editor-bar">
        <label htmlFor="stdin">Entrada de teste</label>
        <div>
          {lesson.examples.map((input, i) => (
            <button
              className="hint"
              disabled={busy}
              key={i}
              onClick={() => changeInput(input)}
            >
              Caso {i + 1}
            </button>
          ))}
        </div>
      </div>
      <input
        id="stdin"
        autoComplete="off"
        spellCheck={false}
        maxLength={1024}
        disabled={busy}
        value={stdin}
        onChange={(e) => changeInput(e.target.value)}
      />
      <label className="consent">
        <input
          type="checkbox"
          checked={consent}
          disabled={busy}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>
          Autorizo enviar código e entradas para {lesson.provider} nesta missão.
          Não inclua dados pessoais ou segredos.
        </span>
      </label>
      <div className="editor-actions">
        <button
          className="hint"
          disabled={!consent || busy}
          onClick={() => send('run')}
        >
          ▶ Executar
        </button>
        <button
          className="primary"
          disabled={!consent || busy}
          onClick={() => send('submit')}
        >
          Enviar resposta
        </button>
      </div>
      <section
        className="console"
        aria-live="polite"
        aria-label="Resultado do programa"
      >
        {busy ? (
          <p>Executando em ambiente isolado…</p>
        ) : failure ? (
          <p role="alert">{failure}</p>
        ) : run ? (
          <>
            <Output result={run} />
            {result &&
              'achievements' in result &&
              result.achievements?.map((name) => (
                <a key={name} href="/conquistas">
                  ★ {name} →
                </a>
              ))}
            <p>
              {run.status === 'ok'
                ? 'Teste livre. Envie a resposta para validar a missão.'
                : 'Confira a mensagem do ambiente e ajuste o código antes de tentar novamente.'}
            </p>
          </>
        ) : feedback ? (
          <>
            <h2>
              {feedback.passed ? 'Missão concluída!' : 'Revise a solução'} ·{' '}
              {feedback.score}/100
            </h2>
            <p>{feedback.passed ? lesson.theory : lesson.hints[0]}</p>
            {result && 'reward' in result && (
              <RewardNotice reward={result.reward} />
            )}
            {feedback.results.map((item, i) => (
              <div key={i} className="test-result" data-ok={item.passed}>
                <strong>
                  {item.hidden ? 'Caso oculto' : 'Caso ' + (i + 1)} ·{' '}
                  {item.passed ? 'Correto' : 'Falhou'}
                </strong>
                {item.hidden ? (
                  !item.passed && (
                    <p>
                      Confira os limites do problema e trate entradas diferentes
                      dos exemplos.
                    </p>
                  )
                ) : (
                  <>
                    <p>
                      Entrada <code>{JSON.stringify(item.input)}</code>
                    </p>
                    <Output result={item} />
                    {!item.passed && (
                      <p>
                        Resultado esperado{' '}
                        <code>{JSON.stringify(item.expected)}</code>
                      </p>
                    )}
                  </>
                )}
              </div>
            ))}
            {feedback.passed && result && 'next' in result && (
              <a
                className="primary"
                href={
                  result.next
                    ? '/missao/' + languageId + '/' + result.next
                    : '/mapa'
                }
              >
                {result.next ? 'Próxima missão →' : 'Voltar ao mapa'}
              </a>
            )}
          </>
        ) : (
          <p>
            Execute com a entrada acima ou envie a resposta para avaliar dois
            casos visíveis e um oculto.
          </p>
        )}
      </section>
    </section>
  )
}
