import type { PrismaClient } from '../../generated/prisma/client'
import { milestones, playerRank } from '../../application/rewards'
import { getStudyStats } from './rewards.server'
type Placement = {
  name: string
  mine: boolean
  position: number
  xp: number
  completed: number
  row: number
  total: number
}
export async function leaderboard(db: PrismaClient, id: string) {
  const scores = await db.$queryRaw<Placement[]>`
 WITH xp AS (
   SELECT "userId",sum(amount)::int AS points FROM "ExperienceHistory" GROUP BY "userId"
 ), wins AS (
   SELECT "userId",count(*)::int AS completed FROM "UserProgress" WHERE "completedAt" IS NOT NULL GROUP BY "userId"
 ), standings AS (
   SELECT p."userId",p."displayName" AS name, COALESCE(points,0) AS xp,completed
   FROM "PlayerProfile" p JOIN wins USING ("userId") LEFT JOIN xp USING ("userId")
 ), positions AS (
   SELECT name, xp,completed,"userId"=${id}::uuid AS mine,
    (rank() OVER (ORDER BY xp DESC,completed DESC))::int AS position,
    (row_number() OVER (ORDER BY xp DESC,completed DESC,"userId"))::int AS row,
    (count(*) OVER ())::int AS total
   FROM standings
 )
 SELECT * FROM positions WHERE row<=50 OR mine ORDER BY row`
  const entries = scores.map((s) => ({
    ...s,
    name: s.name.includes('@') ? 'Jogador' : s.name,
    title: playerRank(s.xp).title,
  }))
  return {
    mine: entries.find((s) => s.mine) ?? null,
    top: entries.filter((s) => s.row <= 50),
    total: entries[0]?.total ?? 0,
  }
}
export async function collection(db: PrismaClient, userId: string) {
  const [catalog, counts, stats] = await Promise.all([
    db.achievement.findMany({
      include: { players: { where: { userId }, select: { earnedAt: true } } },
    }),
    db.userProgress.groupBy({
      by: ['languageId'],
      where: { userId, completedAt: { not: null } },
      _count: true,
    }),
    getStudyStats(db, userId),
  ])
  const progress = milestones(
    counts.reduce((n, c) => n + c._count, 0),
    Math.max(0, ...counts.map((c) => c._count)),
    stats.streak,
    false,
  )
  return Object.entries(progress).map(([id, [value, goal]]) => {
    const item = catalog.find((c) => c.id === id)!
    const earned = item.players[0]?.earnedAt ?? null
    return {
      id,
      name: item.name,
      description: item.description,
      earned,
      value: earned ? goal : Math.min(value, goal),
      goal,
    }
  })
}
export async function activity(db: PrismaClient, userId: string, page: number) {
  const size = 12
  const total = await db.challengeSubmission.count({ where: { userId } })
  const pages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(pages, page)
  const attempts = await db.challengeSubmission.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (current - 1) * size,
    take: size,
    select: {
      id: true,
      createdAt: true,
      levelNumber: true,
      score: true,
      passed: true,
      feedback: true,
      rewards: { select: { amount: true, eventKey: true } },
      progress: {
        select: {
          challenge: {
            select: {
              level: { select: { title: true } },
              language: { select: { name: true } },
            },
          },
        },
      },
    },
  })
  const rows = attempts.map(({ feedback, progress, ...attempt }) => ({
    ...attempt,
    mode:
      feedback &&
      typeof feedback === 'object' &&
      'kind' in feedback &&
      feedback.kind === 'program'
        ? 'Editor'
        : 'Guiado',
    title: progress.challenge.level.title,
    language: progress.challenge.language.name,
    xp: attempt.rewards.reduce((n, r) => n + r.amount, 0),
  }))
  return { rows, total, pages, current }
}
