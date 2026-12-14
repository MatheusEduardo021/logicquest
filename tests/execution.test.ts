import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { it, expect, vi } from 'vitest'
import { connectDatabase } from '../src/infrastructure/database/client.server'
import { lessonRepository } from '../src/infrastructure/database/lessons.server'
import { trackRepository } from '../src/infrastructure/database/tracks.server'
import { evaluateProgram, type CodeRunner } from '../src/application/execution'
import { programRequest } from '../src/features/lessons/validation'
import { processProgram } from '../src/features/lessons/program.server'
import { languages } from '../prisma/lessons/model'

const request = {
  action: 'submit' as const,
  source: 'print(0)',
  stdin: '',
  languageId: 'python' as const,
  levelNumber: 1,
  attemptId: randomUUID(),
  consent: true as const,
  provider: 'https://ce.judge0.com',
}
it('rejeita tentativas de alterar os parâmetros e limites da execução', () => {
  for (const patch of [
    { consent: false },
    { levelNumber: 101 },
    { languageId: 'shell' },
    { source: ' ' },
    { source: 'a'.repeat(16001) },
    { stdin: 'a\nb' },
    { passed: true },
    { tests: [] },
    { memory_limit: 0 },
  ])
    expect(programRequest.safeParse({ ...request, ...patch }).success).toBe(
      false,
    )
})
it('não expõe entrada, diagnóstico nem saída do teste privado', async () => {
  const run: CodeRunner['run'] = async (_, __, stdin) => ({
    status: 'runtime',
    stdout: stdin,
    diagnostic: 'erro ' + stdin,
  })
  const tests = ['1', '2', 'privado'].map((stdin, i) => ({
    stdin,
    hidden: i === 2,
    expectedOutput: stdin,
  }))
  const report = await evaluateProgram({ run }, 'python', 'print(0)', tests)
  expect(report.passed).toBe(false)
  expect(JSON.stringify(report)).not.toContain('privado')
  await expect(
    evaluateProgram({ run }, 'python', 'x', tests.slice(0, 2)),
  ).rejects.toThrow()
})
it('valida o catálogo, a autorização, o limite e o histórico de envios no PostgreSQL', async () => {
  const db = connectDatabase()
  const repo = lessonRepository(db)
  const id = randomUUID()
  const runner = { run: vi.fn<CodeRunner['run']>() }
  const answer = (output: string) => ({
    stdout: output + '\n',
    diagnostic: '',
    status: 'ok' as const,
  })
  const key = { languageId: 'python', levelNumber: 2 }
  try {
    const rows = await db.challenge.findMany({
      where: { languageId: { in: [...languages] } },
      include: { cases: { orderBy: { position: 'asc' } } },
    })
    expect(rows).toHaveLength(500)
    for (const row of rows) {
      expect(row.inputFormat).toBeTruthy()
      expect(row.cases.map((r) => r.hidden)).toEqual([false, false, true])
      expect(new Set(row.cases.map((c) => c.stdin)).size).toBe(3)
      expect(row.cases.every((c) => c.stdin && c.expectedOutput)).toBe(true)
    }
    await db.user.create({
      data: {
        id,
        email: id + '@example.invalid',
        profile: { create: { displayName: 'Editor' } },
      },
    })
    await trackRepository(db).select(id, 'python')
    await processProgram(repo, runner, id, { ...request, levelNumber: 2 })
    await processProgram(repo, runner, id, { ...request, languageId: 'java' })
    expect(runner.run).not.toHaveBeenCalled()
    runner.run.mockResolvedValueOnce(answer('8'))
    await processProgram(repo, runner, id, { ...request, action: 'run' })
    expect(
      await db.userAchievement.count({
        where: { userId: id, achievementId: 'first-run' },
      }),
    ).toBe(1)
    expect(await db.experienceHistory.count({ where: { userId: id } })).toBe(0)
    expect(await db.challengeSubmission.count({ where: { userId: id } })).toBe(
      0,
    )
    runner.run.mockRejectedValueOnce(new Error('indisponível'))
    expect(await processProgram(repo, runner, id, request)).toHaveProperty(
      'error',
    )
    expect(await db.challengeSubmission.count({ where: { userId: id } })).toBe(
      0,
    )
    runner.run
      .mockResolvedValueOnce(answer('8'))
      .mockResolvedValueOnce(answer('9'))
      .mockResolvedValueOnce(answer('0'))
    const failed = await processProgram(repo, runner, id, request)
    expect(failed).toMatchObject({ feedback: { passed: false } })
    expect(await repo.read(id, key)).toBeNull()
    const next = { ...request, attemptId: randomUUID() }
    runner.run
      .mockResolvedValueOnce(answer('8'))
      .mockResolvedValueOnce(answer('9'))
      .mockResolvedValueOnce(answer('21'))
    expect(await processProgram(repo, runner, id, next)).toMatchObject({
      feedback: { passed: true },
      next: 2,
    })
    expect(await repo.read(id, key)).not.toBeNull()
    expect(
      (
        await db.experienceHistory.aggregate({
          where: { userId: id },
          _sum: { amount: true },
        })
      )._sum.amount,
    ).toBe(15)
    expect(await db.challengeSubmission.count({ where: { userId: id } })).toBe(
      2,
    )
    await repo.reserve(id, key, 3)
    expect(await repo.reserve(id, key, 3)).toBe('limited')
  } finally {
    try {
      await db.user.deleteMany({ where: { id } })
    } finally {
      await db.$disconnect()
    }
  }
}, 30000)
