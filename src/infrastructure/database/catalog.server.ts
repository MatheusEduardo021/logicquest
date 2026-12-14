import type { CatalogRepository } from '../../application/catalog'
import type { PrismaClient } from '../../generated/prisma/client'
export function catalogRepository(db: PrismaClient): CatalogRepository {
  return {
    levels: (chapterId) =>
      db.level.findMany({
        where: { chapterId },
        orderBy: { number: 'asc' },
        select: { number: true, title: true, objective: true },
      }),
  }
}
