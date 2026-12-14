import 'dotenv/config'
import { it, expect } from 'vitest'
import { randomUUID } from 'node:crypto'
import {
  studyDate,
  studyStats,
  playerRank,
  xpEvents,
} from '../src/application/rewards'
import { connectDatabase } from '../src/infrastructure/database/client.server'
import { lessonRepository } from '../src/infrastructure/database/lessons.server'
import { trackRepository } from '../src/infrastructure/database/tracks.server'
import { restorePlayer } from '../src/infrastructure/database/rewards.server'
import {
  collection,
  leaderboard,
  activity,
} from '../src/infrastructure/database/game.server'

it('calcula títulos, limiares de XP e bônus', () => {
  expect(playerRank(0)).toMatchObject({
    level: 1,
    title: 'Novato',
    remaining: 100,
  })
  expect(playerRank(99).remaining).toBe(1)
  expect(playerRank(100)).toMatchObject({
    level: 2,
    title: 'Aprendiz',
    remaining: 125,
  })
  expect(playerRank(224).level).toBe(2)
  expect(playerRank(225).level).toBe(3)
  expect(playerRank(375).level).toBe(4)
  expect(
    xpEvents('java', 100, 40, true).reduce((n, e) => n + e.amount, 0),
  ).toBe(215)
})
it('mede dias civis de São Paulo, tolera ontem e preserva o recorde', () => {
  expect(studyDate(new Date('2026-12-12T02:59:59Z'))).toBe('2026-12-11')
  expect(studyDate(new Date('2026-12-12T03:00:00Z'))).toBe('2026-12-12')
  const history = [
    '2026-01-01',
    '2026-01-01',
    '2025-12-31',
    '2026-01-02',
    '2026-01-06',
  ]
  expect(studyStats(history, '2026-01-07')).toEqual({
    days: 4,
    best: 3,
    streak: 1,
  })
  expect(studyStats(history, '2026-01-08').streak).toBe(0)
})
it('resiste a envios simultâneos, recupera progresso antigo e classifica empates', async () => {
  const db = connectDatabase()
  const repo = lessonRepository(db)
  const a = randomUUID(),
    b = randomUUID(),
    c = randomUUID()
  const key = { languageId: 'python', levelNumber: 1 }
  const answer = { token: '*', answers: ['8', '9'] }
  const total = async (userId: string) =>
    (
      await db.experienceHistory.aggregate({
        where: { userId },
        _sum: { amount: true },
      })
    )._sum.amount
  try {
    for (const id of [a, b, c]) {
      await db.user.create({
        data: {
          id,
          email: id + '@example.invalid',
          profile: { create: { displayName: 'Teste ' + id.slice(0, 4) } },
        },
      })
      await trackRepository(db).select(id, 'python')
    }
    const two = await Promise.all(
      [1, 2].map(() =>
        repo.visit(a, key, { ...answer, attemptId: randomUUID() }),
      ),
    )
    expect(
      two.map((v) => v?.reward?.xp).sort((x, y) => (x ?? 0) - (y ?? 0)),
    ).toEqual([0, 20])
    expect(await total(a)).toBe(20)
    expect(await db.userAchievement.count({ where: { userId: a } })).toBe(1)
    for (const id of [b, c]) {
      const scope = { userId: id, ...key }
      await db.userProgress.create({
        data: { ...scope, completedAt: new Date('2025-01-05T12:00:00Z') },
      })
      await db.challengeSubmission.createMany({
        data: Array.from({ length: 5 }, (_, i) => ({
          ...scope,
          passed: i === 4,
          score: i === 4 ? 100 : 0,
          code: 'teste',
          feedback: { kind: 'program', results: [{ status: 'ok' }] },
          createdAt: new Date(Date.UTC(2025, 0, i + 1, 12)),
        })),
      })
      for (let i = 0; i < 2; i++)
        await db.$transaction((tx) => restorePlayer(tx, id))
      expect(await total(id)).toBe(15)
      const medals = await collection(db, id)
      expect(
        medals
          .filter((m) => m.earned)
          .map((m) => m.id)
          .sort(),
      ).toEqual(['first-run', 'first-win', 'streak-five'])
      const log = await activity(db, id, 1)
      expect(log.rows[0]).toMatchObject({ mode: 'Editor', xp: 15 })
      expect(log.rows[0]).not.toHaveProperty('feedback')
    }
    const rank = async (id: string) => (await leaderboard(db, id)).mine!
    const first = await rank(a),
      second = await rank(b)
    expect(first.position).toBeLessThan(second.position)
    expect(second.position).toBe((await rank(c)).position)
    expect(first).not.toHaveProperty('email')
    expect(first).not.toHaveProperty('userId')
    await db.userProgress.create({
      data: {
        userId: c,
        languageId: 'python',
        levelNumber: 2,
        completedAt: new Date(),
      },
    })
    expect((await rank(c)).position).toBeLessThan((await rank(b)).position)
    expect(
      await db.experienceHistory.count({
        where: { userId: b, submissionId: null },
      }),
    ).toBe(0)
  } finally {
    try {
      await db.user.deleteMany({ where: { id: { in: [a, b, c] } } })
    } finally {
      await db.$disconnect()
    }
  }
}, 30000)
