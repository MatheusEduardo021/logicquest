import { db, userId } from '../player/data.server'
import { lessonRepository } from '../../infrastructure/database/lessons.server'
import type { LessonKey, Submission } from './validation'
import { providerUrl } from '../../infrastructure/execution/judge.server'
import { supported, type LanguageId } from '../../application/execution'
const runtime: Record<LanguageId, string> = {
  python: 'Python 3.12',
  javascript: 'Node.js 22',
  typescript: 'TypeScript 5.6',
  java: 'JDK 17',
  csharp: 'Mono 6.6',
}
export async function readLesson(key: LessonKey) {
  const lesson = await lessonRepository(db()).read(await userId(), key)
  const id = supported.find((language) => language === key.languageId)
  return lesson
    ? {
        ...lesson,
        provider: providerUrl().origin,
        runtime: id ? runtime[id] : lesson.language,
      }
    : null
}
export async function beginLesson(key: LessonKey) {
  const result = await lessonRepository(db()).visit(await userId(), key)
  return !!result
}
export async function checkLesson(data: Submission) {
  const result = await lessonRepository(db()).visit(await userId(), data, data)
  if (!result?.feedback || !('correctToken' in result.feedback)) return null
  return { feedback: result.feedback, next: result.next, reward: result.reward }
}
