import { z } from 'zod'
export interface CatalogRepository {
  levels(
    chapterId: string,
  ): Promise<{ number: number; title: string; objective: string }[]>
}
export function listChapterLevels(repo: CatalogRepository, chapterId: unknown) {
  return repo.levels(z.string().min(1).max(64).parse(chapterId))
}
