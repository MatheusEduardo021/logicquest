import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { it, expect } from 'vitest'
import { languages } from '../prisma/lessons/model'
import { connectDatabase } from '../src/infrastructure/database/client.server'
import { lessonRepository } from '../src/infrastructure/database/lessons.server'
import { trackRepository } from '../src/infrastructure/database/tracks.server'
import { selectLanguage } from '../src/application/tracks'
import { frontier, mapStatus, assess } from '../src/application/progression'
import { choices } from '../src/features/lessons/options.server'
import { activity } from '../src/infrastructure/database/game.server'

it('uma lacuna na sequência bloqueia níveis posteriores, mesmo com registros antigos', () => {
  const progress = [1, 3, 4].map((levelNumber) => ({
    levelNumber,
    completedAt: new Date(),
  }))
  const limit = frontier(progress)
  expect(limit).toBe(2)
  expect(mapStatus(3, limit, true, true)).toBe('Bloqueado')
  expect(mapStatus(2, limit, false, true)).toBe('Disponível')
  expect(mapStatus(2, limit, true, true)).toBe('Em andamento')
  expect(mapStatus(2, limit, true, false)).toBe('Em preparação')
  expect(
    assess('+', ['Não', 'Ola,mundo!'], '+', ['nao', 'Ola, mundo!']).cases,
  ).toEqual([true, false])
  expect(assess('+', ['15', '12'], '-', ['15', '12']).passed).toBe(false)
  expect(assess('==', ['007', '1, 2'], '==', ['7', '1,2']).cases).toEqual([
    false,
    true,
  ])
})
it('percorre as 500 missões no PostgreSQL, com falhas, revisão, concorrência e isolamento', async () => {
  const db = connectDatabase()
  const repo = lessonRepository(db)
  const tracks = trackRepository(db)
  const userId = randomUUID()
  const stranger = randomUUID()
  try {
    for (const id of [userId, stranger]) {
      await db.user.create({
        data: {
          id,
          email: id + '@example.invalid',
          profile: { create: { displayName: 'Teste curricular' } },
        },
      })
    }
    await selectLanguage(tracks, { userId: stranger, languageId: 'python' })
    for (const languageId of languages) {
      await selectLanguage(tracks, { userId, languageId })
      const rows = await db.challenge.findMany({
        where: { languageId },
        include: {
          cases: { where: { hidden: false }, orderBy: { position: 'asc' } },
        },
        orderBy: { levelNumber: 'asc' },
      })
      expect(rows).toHaveLength(100)
      expect(new Set(rows.map((r) => r.theory)).size).toBe(100)
      expect(new Set(rows.map((r) => r.prompt)).size).toBe(100)
      expect(new Set(rows.map((r) => r.hints[1])).size).toBe(100)
      for (const [level, outputs] of [
        [25, ['10', '28']],
        [50, ['5,2', '0,8']],
        [75, ['8', '15']],
        [100, ['C', 'B']],
      ] as const) {
        expect(rows[level - 1]?.cases.map((c) => c.expectedOutput)).toEqual(
          outputs,
        )
      }
      const key = (levelNumber: number) => ({ languageId, levelNumber })
      const wrong = { token: '?', answers: ['?', '?'], attemptId: randomUUID() }
      expect(await repo.read(userId, key(2))).toBeNull()
      expect(await repo.visit(userId, key(2), wrong)).toBeNull()
      expect((await repo.visit(userId, key(1), wrong))?.feedback?.passed).toBe(
        false,
      )
      expect(await repo.read(userId, key(2))).toBeNull()
      for (const [i, row] of rows.entries()) {
        expect(row.levelNumber).toBe(i + 1)
        expect(row.starterCode.split('____')).toHaveLength(2)
        expect(row.cases).toHaveLength(2)
        expect(row.cases.map((c) => c.position)).toEqual([0, 1])
        const token = row.missingToken!
        const options = choices(token, languageId)
        expect(options).toContain(token)
        expect(new Set(options).size).toBeGreaterThanOrEqual(3)
        expect(row.hints).toHaveLength(2)
        expect(row.example.length).toBeGreaterThan(10)
        const answer = {
          token,
          answers: row.cases.map((c) => c.expectedOutput),
          attemptId: randomUUID(),
        }
        const scope = key(i + 1)
        if ([25, 50, 75].includes(i + 1)) {
          expect(await repo.visit(userId, key(i + 2), wrong)).toBeNull()
        }
        const result = await repo.visit(userId, scope, answer)
        expect(result?.feedback?.passed).toBe(true)
        if (languageId === 'python' && i === 4)
          expect(result?.reward?.promotion).toMatchObject({
            level: 2,
            title: 'Aprendiz',
          })
        expect(result?.next).toBe(i === 99 ? null : i + 2)
        if (i === 0) {
          await repo.visit(userId, scope, { ...wrong, attemptId: randomUUID() })
          expect((await repo.read(userId, key(1)))?.completed).toBe(true)
          expect(await repo.read(userId, key(2))).not.toBeNull()
          const replay = { ...answer, attemptId: randomUUID() }
          await Promise.all([
            repo.visit(userId, scope, replay),
            repo.visit(userId, scope, replay),
          ])
          expect(
            await db.challengeSubmission.count({
              where: { id: replay.attemptId },
            }),
          ).toBe(1)
          expect(await repo.read(stranger, key(2))).toBeNull()
          if (languageId !== 'python')
            expect(
              await repo.read(userId, { languageId: 'python', levelNumber: 1 }),
            ).toBeNull()
        }
      }
      expect((await repo.read(userId, key(1)))?.completed).toBe(true)
      expect(await repo.visit(userId, key(101), wrong)).toBeNull()
      expect(
        await db.userProgress.count({
          where: { userId, languageId, completedAt: { not: null } },
        }),
      ).toBe(100)
    }
    expect(
      (
        await db.experienceHistory.aggregate({
          where: { userId },
          _sum: { amount: true },
        })
      )._sum.amount,
    ).toBe(18475)
    const latest = await activity(db, userId, 1)
    const older = await activity(db, userId, 2)
    expect(latest.rows).toHaveLength(12)
    expect(new Set([...latest.rows, ...older.rows].map((r) => r.id)).size).toBe(
      24,
    )
    expect((await activity(db, stranger, 1)).total).toBe(0)
    const medals = await db.userAchievement.findMany({ where: { userId } })
    expect(medals.map((m) => m.achievementId).sort()).toEqual([
      'chapter',
      'first-win',
      'mastery',
      'quarter',
      'ten-wins',
    ])
    expect(
      await db.experienceHistory.count({ where: { userId: stranger } }),
    ).toBe(0)
  } finally {
    try {
      await db.user.deleteMany({ where: { id: { in: [userId, stranger] } } })
    } finally {
      await db.$disconnect()
    }
  }
}, 180000)
