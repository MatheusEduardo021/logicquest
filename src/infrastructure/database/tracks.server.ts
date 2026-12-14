import type { TrackRepository } from '../../application/tracks'
import type { PrismaClient } from '../../generated/prisma/client'
export function trackRepository(db: PrismaClient): TrackRepository {
  return {
    languages: () =>
      db.programmingLanguage.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, description: true },
      }),
    async select(userId, languageId) {
      await db.$transaction(async (tx) => {
        await tx.playerProfile.update({
          where: { userId },
          data: { selectedLanguageId: languageId },
        })
        await tx.userLanguageProgress.upsert({
          where: { userId_languageId: { userId, languageId } },
          create: { userId, languageId },
          update: {},
        })
      })
    },
  }
}
