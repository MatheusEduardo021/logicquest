import { db, userId } from '../player/data.server'
import { lessonRepository } from '../../infrastructure/database/lessons.server'
import {
  judgeRunner,
  providerUrl,
} from '../../infrastructure/execution/judge.server'
import { evaluateProgram, type CodeRunner } from '../../application/execution'
import type { ProgramRequest } from './validation'

export async function executeProgram(data: ProgramRequest) {
  const owner = await userId()
  if (data.provider !== providerUrl().origin)
    return { error: 'O serviço mudou. Recarregue a missão.' } as const
  return processProgram(lessonRepository(db()), judgeRunner(), owner, data)
}

export async function processProgram(
  repo: Pick<
    ReturnType<typeof lessonRepository>,
    'reserve' | 'visit' | 'successfulRun'
  >,
  runner: CodeRunner,
  owner: string,
  data: ProgramRequest,
) {
  const { languageId, levelNumber, attemptId, source, stdin, action } = data
  const key = { languageId, levelNumber }
  const tests = await repo.reserve(owner, key, action === 'submit' ? 3 : 1)
  if (tests === 'limited')
    return {
      error: 'Limite de execuções atingido. Tente novamente em um minuto.',
    } as const
  if (!tests)
    return {
      error: 'Missão indisponível. Volte ao mapa e confira a trilha ativa.',
    } as const
  let feedback
  try {
    if (action === 'run') {
      const run = await runner.run(languageId, source, stdin)
      const achievements =
        run.status === 'ok' ? await repo.successfulRun(owner, key) : []
      return { run, achievements } as const
    }
    feedback = await evaluateProgram(runner, languageId, source, tests)
  } catch {
    return {
      error:
        'O serviço de execução não respondeu corretamente. Nenhuma tentativa registrada. Tente de novo.',
    } as const
  }
  const saved = await repo.visit(owner, key, {
    source,
    attemptId,
    feedback,
    tests,
  })
  if (!saved?.feedback)
    return { error: 'A missão mudou. Volte ao mapa para recarregar.' } as const
  return { feedback, next: saved.next, reward: saved.reward } as const
}
