import { z } from 'zod'
export interface TrackRepository {
  languages(): Promise<{ id: string; name: string; description: string }[]>
  select(userId: string, languageId: string): Promise<void>
}
export function listLanguages(repo: TrackRepository) {
  return repo.languages()
}
const selection = z.object({
  userId: z.uuid(),
  languageId: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/),
})
export function selectLanguage(repo: TrackRepository, input: unknown) {
  const { userId, languageId } = selection.parse(input)
  return repo.select(userId, languageId)
}
