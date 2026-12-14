import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { connectDatabase } from '../src/infrastructure/database/client.server'
import { catalogRepository } from '../src/infrastructure/database/catalog.server'
import { trackRepository } from '../src/infrastructure/database/tracks.server'
import { listChapterLevels } from '../src/application/catalog'
import { listLanguages, selectLanguage } from '../src/application/tracks'
it('lê o catálogo inicial e preserva as duas trilhas após reconexão', async () => {
  const writer = connectDatabase()
  const reader = connectDatabase()
  const userId = randomUUID()
  try {
    const tracks = trackRepository(writer)
    expect((await listLanguages(tracks)).map((row) => row.id)).toEqual([
      'csharp',
      'java',
      'javascript',
      'python',
      'typescript',
    ])
    const catalog = catalogRepository(writer)
    for (const [index, chapter] of [
      'fundamentos',
      'sequencias',
      'estruturas',
      'estrategias',
    ].entries()) {
      const levels = await listChapterLevels(catalog, chapter)
      expect(levels.map((row) => row.number)).toEqual(
        Array.from({ length: 25 }, (_, i) => i + 1 + 25 * index),
      )
    }
    expect(await writer.achievement.count()).toBeGreaterThanOrEqual(7)
    await writer.user.create({
      data: {
        id: userId,
        email: userId + '@example.invalid',
        profile: { create: { displayName: 'Teste de persistência' } },
      },
    })
    for (const languageId of ['python', 'javascript', 'python']) {
      await selectLanguage(tracks, { userId, languageId })
    }
    await expect(
      selectLanguage(tracks, { userId, languageId: 'inexistente' }),
    ).rejects.toMatchObject({ code: 'P2003' })
    await writer.$disconnect()
    const saved = await reader.playerProfile.findUniqueOrThrow({
      where: { userId },
    })
    expect(saved.selectedLanguageId).toBe('python')
    const languages = await reader.userLanguageProgress.findMany({
      where: { userId },
      orderBy: { languageId: 'asc' },
    })
    expect(languages.map((row) => row.languageId)).toEqual([
      'javascript',
      'python',
    ])
  } finally {
    try {
      await reader.user.deleteMany({ where: { id: userId } })
    } finally {
      await Promise.all([writer.$disconnect(), reader.$disconnect()])
    }
  }
}, 30000)
