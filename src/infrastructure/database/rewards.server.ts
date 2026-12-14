import type { Prisma } from '../../generated/prisma/client'
import {
  emptyReward,
  milestones,
  playerRank,
  rewardName,
  studyStats,
  xpEvents,
  type Reward,
} from '../../application/rewards'
type Tx = Prisma.TransactionClient
export async function getStudyStats(tx: Tx, userId: string) {
  const days = await tx.$queryRaw<
    { day: string }[]
  >`SELECT DISTINCT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS day FROM "ChallengeSubmission" WHERE "userId"=${userId}::uuid`
  return studyStats(days.map((d) => d.day))
}
async function unlock(tx: Tx, userId: string, ids: string[]) {
  if (!ids.length) return []
  const earned = await tx.userAchievement.createManyAndReturn({
    data: ids.map((achievementId) => ({ userId, achievementId })),
    skipDuplicates: true,
    select: { achievementId: true },
  })
  if (!earned.length) return []
  const rows = await tx.achievement.findMany({
    where: { id: { in: earned.map((e) => e.achievementId) } },
    select: { name: true },
    orderBy: { id: 'asc' },
  })
  return rows.map((row) => row.name)
}
export async function rewardRun(tx: Tx, userId: string) {
  return unlock(tx, userId, ['first-run'])
}
async function checkAwards(tx: Tx, userId: string, executed: boolean) {
  const groups = await tx.userProgress.groupBy({
    by: ['languageId'],
    where: { userId, completedAt: { not: null } },
    _count: true,
  })
  const counts = groups.map((g) => g._count)
  const stats = await getStudyStats(tx, userId)
  const progress = milestones(
    counts.reduce((n, v) => n + v, 0),
    Math.max(0, ...counts),
    stats.best,
    executed,
  )
  const eligible = Object.entries(progress)
    .filter(([, [value, target]]) => value >= target)
    .map(([id]) => id)
  return unlock(tx, userId, eligible)
}
type Completion = {
  languageId: string
  levelNumber: number
  xp: number
  submissionId: string
  createdAt: Date
  perfect: boolean
}
function entries(userId: string, c: Completion) {
  return xpEvents(c.languageId, c.levelNumber, c.xp, c.perfect).map(
    (event) => ({
      ...event,
      userId,
      submissionId: c.submissionId,
      createdAt: c.createdAt,
    }),
  )
}
export async function grant(
  tx: Tx,
  userId: string,
  executed: boolean,
  completion?: Completion,
): Promise<Reward> {
  const reward = emptyReward()
  if (completion) {
    const events = await tx.experienceHistory.createManyAndReturn({
      data: entries(userId, completion),
      skipDuplicates: true,
      select: { amount: true, eventKey: true },
    })
    reward.parts = events.map((e) => ({
      name: rewardName(e.eventKey),
      amount: e.amount,
    }))
    reward.xp = events.reduce((total, e) => total + e.amount, 0)
    const amount =
      (
        await tx.experienceHistory.aggregate({
          where: { userId },
          _sum: { amount: true },
        })
      )._sum.amount ?? 0
    const rank = playerRank(amount)
    if (rank.level > playerRank(amount - reward.xp).level)
      reward.promotion = rank
  }
  reward.achievements = await checkAwards(tx, userId, executed)
  return reward
}

// Dados anteriores à Fase 7. Cada missão usa a primeira aprovação e a data original.
export async function restoreRewards(tx: Tx) {
  const players = await tx.challengeSubmission.findMany({
    distinct: ['userId'],
    select: { userId: true },
  })
  for (const { userId } of players) await restorePlayer(tx, userId)
}
export async function restorePlayer(tx: Tx, userId: string) {
  await tx.$queryRaw`SELECT "userId" FROM "PlayerProfile" WHERE "userId"=${userId}::uuid FOR UPDATE`
  const passed = await tx.$queryRaw<Completion[]>`
    WITH attempts AS (
     SELECT s.*, row_number() OVER (PARTITION BY "languageId","levelNumber" ORDER BY "createdAt",id) AS attempt
     FROM "ChallengeSubmission" s WHERE "userId"=${userId}::uuid
    )
    SELECT DISTINCT ON (s."languageId",s."levelNumber") s."languageId",s."levelNumber",s.id AS "submissionId",s."createdAt",s.attempt=1 AS perfect,c.xp
    FROM attempts s JOIN "Challenge" c USING ("languageId","levelNumber")
    JOIN "UserProgress" p USING ("userId","languageId","levelNumber")
    WHERE s.passed AND p."completedAt" IS NOT NULL
    ORDER BY s."languageId",s."levelNumber",s."createdAt",s.id`
  const data = passed
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .flatMap((c) => entries(userId, c))
  if (data.length)
    await tx.experienceHistory.createMany({ data, skipDuplicates: true })
  const executed = await tx.$queryRaw<
    { ran: boolean }[]
  >`SELECT EXISTS(SELECT 1 FROM "ChallengeSubmission" WHERE "userId"=${userId}::uuid AND feedback->>'kind'='program' AND feedback->'results' @> '[{"status":"ok"}]'::jsonb) AS ran`
  await checkAwards(tx, userId, !!executed[0]?.ran)
}
