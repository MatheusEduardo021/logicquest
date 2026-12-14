import 'dotenv/config'
import {
  getRequestHeaders,
  setResponseHeader,
} from '@tanstack/react-start/server'
import { redirect } from '@tanstack/react-router'
import { getAuth } from '../auth/auth.server'
import { connectDatabase } from '../../infrastructure/database/client.server'
import { listLanguages, selectLanguage } from '../../application/tracks'
import { trackRepository } from '../../infrastructure/database/tracks.server'
import { frontier, mapStatus } from '../../application/progression'
import { publishedChallenge } from '../../infrastructure/database/lessons.server'
import { getStudyStats } from '../../infrastructure/database/rewards.server'
import { playerRank } from '../../application/rewards'
let client: ReturnType<typeof connectDatabase>
export function db() {
  return (client ??= connectDatabase())
}
export async function userId() {
  setResponseHeader('Cache-Control', 'private, no-store')
  const session = await getAuth().api.getSession({
    headers: getRequestHeaders(),
  })
  if (!session) throw redirect({ to: '/entrar' })
  return session.user.id
}
async function catalog() {
  const [languages, chapters] = await Promise.all([
    listLanguages(trackRepository(db())),
    db().chapter.findMany({
      orderBy: { position: 'asc' },
      select: {
        id: true,
        title: true,
        position: true,
        difficulty: { select: { name: true } },
        levels: {
          orderBy: { number: 'asc' },
          select: { number: true, title: true, objective: true },
        },
      },
    }),
  ])
  return {
    languages,
    chapters,
    total: chapters.reduce((sum, c) => sum + c.levels.length, 0),
  }
}
export async function publicOverview() {
  const [book, session] = await Promise.all([
    catalog(),
    getAuth().api.getSession({ headers: getRequestHeaders() }),
  ])
  // A prévia usa somente o objetivo inicial e os limites do capítulo.
  const chapters = book.chapters.map(({ levels, ...chapter }) => ({
    ...chapter,
    levels: [levels[0], levels.at(-1)],
  }))
  return { ...book, chapters, signedIn: Boolean(session) }
}
export async function rememberLevel(languageId: string, levelNumber: number) {
  const id = await userId()
  await db().userLanguageProgress.update({
    where: { userId_languageId: { userId: id, languageId } },
    data: { viewedLevelNumber: levelNumber, viewedAt: new Date() },
    select: { languageId: true },
  })
}
export async function choose(languageId: string) {
  await selectLanguage(trackRepository(db()), {
    userId: await userId(),
    languageId,
  })
}
export async function playerOverview() {
  const id = await userId()
  const [profile, tracks, xp, awards, history, performance, stats, book] =
    await Promise.all([
      db().playerProfile.findUniqueOrThrow({
        where: { userId: id },
        select: {
          displayName: true,
          selectedLanguage: true,
          user: { select: { email: true, createdAt: true } },
        },
      }),
      db().userLanguageProgress.findMany({
        where: { userId: id },
        select: {
          language: true,
          viewedLevelNumber: true,
          viewedAt: true,
          levels: {
            select: { levelNumber: true, accessedAt: true, completedAt: true },
            orderBy: [{ accessedAt: 'desc' }, { levelNumber: 'desc' }],
          },
        },
      }),
      db().experienceHistory.aggregate({
        where: { userId: id },
        _sum: { amount: true },
      }),
      db().userAchievement.findMany({
        where: { userId: id },
        select: { achievement: true, earnedAt: true },
        orderBy: { earnedAt: 'desc' },
      }),
      db().challengeSubmission.findMany({
        where: { userId: id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          levelNumber: true,
          createdAt: true,
          passed: true,
          score: true,
          rewards: { select: { amount: true } },
          progress: {
            select: {
              challenge: {
                select: {
                  language: { select: { name: true } },
                  level: { select: { title: true } },
                },
              },
            },
          },
        },
      }),
      db().challengeSubmission.groupBy({
        by: ['languageId', 'passed'],
        where: { userId: id },
        _count: true,
      }),
      getStudyStats(db(), id),
      catalog(),
    ])
  const track = tracks.find(
    (t) => t.language.id === profile.selectedLanguage?.id,
  )
  const lastAccess = track?.levels[0]
  const lastNumber =
    track?.viewedLevelNumber &&
    track.viewedAt &&
    (!lastAccess || track.viewedAt > lastAccess.accessedAt)
      ? track.viewedLevelNumber
      : lastAccess?.levelNumber
  const languages = book.languages.map((lang) => {
    const studied = tracks.find((t) => t.language.id === lang.id)
    const results = performance.filter((r) => r.languageId === lang.id)
    return {
      ...lang,
      started: !!studied,
      attempts: results.reduce((n, r) => n + r._count, 0),
      success: results.find((r) => r.passed)?._count ?? 0,
      completed: studied?.levels.filter((l) => l.completedAt).length ?? 0,
    }
  })
  const amount = xp._sum.amount ?? 0
  return {
    profile,
    languages,
    total: book.total,
    amount,
    rank: playerRank(amount),
    ...stats,
    awards,
    history,
    attempts: performance.reduce((n, r) => n + r._count, 0),
    success: performance.reduce((n, r) => n + (r.passed ? r._count : 0), 0),
    completed: languages.reduce((n, l) => n + l.completed, 0),
    last: lastNumber
      ? book.chapters
          .flatMap((c) => c.levels)
          .find((l) => l.number === lastNumber)
      : null,
  }
}
export async function mapData() {
  const id = await userId()
  const profile = await db().playerProfile.findUniqueOrThrow({
    where: { userId: id },
    select: { selectedLanguage: true },
  })
  const language = profile.selectedLanguage
  const [book, missions, progress] = await Promise.all([
    catalog(),
    language
      ? db().challenge.findMany({
          where: {
            languageId: language.id,
            ...publishedChallenge,
          },
          select: { levelNumber: true },
        })
      : [],
    language
      ? db().userProgress.findMany({
          where: { userId: id, languageId: language.id },
          select: { levelNumber: true, completedAt: true },
        })
      : [],
  ])
  const published = new Set(missions.map((m) => m.levelNumber))
  const records = new Set(progress.map((p) => p.levelNumber))
  const limit = frontier(progress)
  const chapters = book.chapters.map((ch) => ({
    ...ch,
    levels: ch.levels.map((l) => {
      const status = mapStatus(
        l.number,
        limit,
        records.has(l.number),
        published.has(l.number),
      )
      return { ...l, status }
    }),
  }))
  return { language, chapters }
}
