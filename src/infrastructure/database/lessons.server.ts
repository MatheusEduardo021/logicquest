import type { PrismaClient, Prisma } from '../../generated/prisma/client'
import { assess, frontier } from '../../application/progression'
import { emptyReward } from '../../application/rewards'
import { grant, rewardRun } from './rewards.server'
import { choices } from '../../features/lessons/options.server'
import type { ProgramFeedback, ProgramTest } from '../../application/execution'

type Key = { languageId: string; levelNumber: number }
type Answer = { token: string; answers: string[]; attemptId: string }
type Evaluated = {
  source: string
  feedback: ProgramFeedback
  attemptId: string
  tests: ProgramTest[]
}

async function programTests(tx: Prisma.TransactionClient, key: Key) {
  const rows = await tx.testCase.findMany({
    where: {
      languageId: key.languageId,
      levelNumber: key.levelNumber,
      position: { in: [0, 1, 2] },
    },
    orderBy: { position: 'asc' },
    select: { stdin: true, expectedOutput: true, hidden: true },
  })
  return rows.flatMap(({ stdin, expectedOutput, hidden }) =>
    stdin === null ? [] : [{ stdin, expectedOutput, hidden }],
  )
}

export const publishedChallenge = {
  missingToken: { not: null },
  AND: [0, 1].map((position) => ({
    cases: { some: { position, hidden: false } },
  })),
} satisfies Prisma.ChallengeWhereInput

async function authorized(
  tx: Prisma.TransactionClient,
  userId: string,
  key: Key,
) {
  const { languageId, levelNumber } = key
  const profile = await tx.playerProfile.findUnique({
    where: { userId },
    select: { selectedLanguageId: true },
  })
  if (profile?.selectedLanguageId !== languageId) return null
  const track = await tx.userLanguageProgress.findUnique({
    where: { userId_languageId: { userId, languageId } },
    select: { levels: { select: { levelNumber: true, completedAt: true } } },
  })
  if (!track || levelNumber > frontier(track.levels)) return null
  const challenge = await tx.challenge.findUnique({
    where: { languageId_levelNumber: { languageId, levelNumber } },
    include: {
      cases: {
        where: { hidden: false, position: { in: [0, 1] } },
        orderBy: { position: 'asc' },
      },
    },
  })
  if (!challenge?.missingToken || challenge.cases.length !== 2) return null
  const completed = track.levels.some(
    (p) => p.levelNumber === levelNumber && p.completedAt,
  )
  return { challenge, completed, token: challenge.missingToken }
}
export function lessonRepository(db: PrismaClient) {
  return {
    async read(userId: string, key: Key) {
      const view = await authorized(db, userId, key)
      if (!view) return null
      const { challenge, completed, token } = view
      const [language, level] = await Promise.all([
        db.programmingLanguage.findUniqueOrThrow({
          where: { id: key.languageId },
          select: { name: true },
        }),
        db.level.findUniqueOrThrow({ where: { number: key.levelNumber } }),
      ])
      return {
        completed,
        language: language.name,
        level,
        example: challenge.example,
        theory: challenge.theory,
        prompt: challenge.prompt,
        code: challenge.starterCode,
        options: choices(token, key.languageId),
        hints: challenge.hints,
        inputs: challenge.cases.map((c) => c.input),
        inputFormat: challenge.inputFormat,
        examples: challenge.cases.map((c) => c.stdin ?? ''),
        xp: challenge.xp,
      }
    },
    async successfulRun(userId: string, key: Key) {
      return db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "userId" FROM "PlayerProfile" WHERE "userId"=${userId}::uuid FOR UPDATE`
        if (!(await authorized(tx, userId, key))) return []
        return rewardRun(tx, userId)
      })
    },
    async reserve(userId: string, key: Key, cost: number) {
      return db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "userId" FROM "PlayerProfile" WHERE "userId"=${userId}::uuid FOR UPDATE`
        const view = await authorized(tx, userId, key)
        if (!view?.challenge.inputFormat) return null
        const tests = await programTests(tx, key)
        if (
          tests.length !== 3 ||
          tests[0]?.hidden ||
          tests[1]?.hidden ||
          !tests[2]?.hidden
        )
          return null
        const profile = await tx.playerProfile.findUniqueOrThrow({
          where: { userId },
        })
        const now = new Date()
        const reset =
          !profile.executionWindow ||
          now.getTime() - profile.executionWindow.getTime() >= 60000
        const count = (reset ? 0 : profile.executionCount) + cost
        if (count > 15) return 'limited' as const
        await tx.playerProfile.update({
          where: { userId },
          data: {
            executionWindow: reset ? now : profile.executionWindow,
            executionCount: count,
          },
        })
        return tests
      })
    },
    async visit(userId: string, key: Key, answer?: Answer | Evaluated) {
      return db.$transaction(async (tx) => {
        // A troca de linguagem e os envios de uma mesma conta passam pela mesma linha.
        await tx.$queryRaw`SELECT "userId" FROM "PlayerProfile" WHERE "userId"=${userId}::uuid FOR UPDATE`
        const view = await authorized(tx, userId, key)
        if (!view) return null
        const { challenge, completed, token } = view
        const { languageId, levelNumber } = key
        const scope = { userId, languageId, levelNumber }
        const where = { userId_languageId_levelNumber: scope }
        const accessedAt = new Date()
        await tx.userProgress.upsert({
          where,
          create: { ...scope, accessedAt },
          update: { accessedAt },
        })
        if (!answer) return { started: true as const }
        if (
          'source' in answer &&
          JSON.stringify(answer.tests) !==
            JSON.stringify(await programTests(tx, key))
        )
          return null
        const feedback =
          'source' in answer
            ? answer.feedback
            : assess(
                answer.token,
                answer.answers,
                token,
                challenge.cases.map((c) => c.expectedOutput),
              )
        const code =
          'source' in answer
            ? answer.source
            : JSON.stringify({
                token: answer.token,
                answers: answer.answers,
              })
        const previous = await tx.challengeSubmission.findUnique({
          where: { id: answer.attemptId },
        })
        let reward = emptyReward()
        if (previous) {
          if (
            previous.userId !== userId ||
            previous.languageId !== languageId ||
            previous.levelNumber !== levelNumber ||
            previous.code !== code ||
            previous.passed !== feedback.passed
          )
            throw new Error('Identificador de tentativa já utilizado.')
        } else {
          const saved = await tx.challengeSubmission.create({
            data: {
              ...scope,
              id: answer.attemptId,
              code,
              feedback,
              passed: feedback.passed,
              score: feedback.score,
              createdAt: accessedAt,
            },
          })
          const firstWin = feedback.passed && !completed
          if (firstWin)
            await tx.userProgress.update({
              where,
              data: { completedAt: accessedAt },
            })
          const executed =
            'kind' in feedback &&
            feedback.results.some(
              (item) => !item.hidden && item.status === 'ok',
            )
          reward = await grant(
            tx,
            userId,
            executed,
            firstWin
              ? {
                  languageId,
                  levelNumber,
                  xp: challenge.xp,
                  submissionId: saved.id,
                  createdAt: accessedAt,
                  perfect: !(await tx.challengeSubmission.findFirst({
                    where: { ...scope, passed: false },
                    select: { id: true },
                  })),
                }
              : undefined,
          )
        }
        const next = feedback.passed
          ? await tx.challenge.findUnique({
              where: {
                ...publishedChallenge,
                languageId_levelNumber: {
                  languageId,
                  levelNumber: levelNumber + 1,
                },
              },
              select: { levelNumber: true },
            })
          : null
        return {
          started: true as const,
          feedback,
          reward,
          next: next?.levelNumber ?? null,
        }
      })
    },
  }
}
