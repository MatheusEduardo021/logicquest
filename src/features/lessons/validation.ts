import { z } from 'zod'
import { supported } from '../../application/execution'
export const lessonKey = z.object({
  languageId: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/),
  levelNumber: z.number().int().min(1).max(100),
})
const response = z.string().trim().min(1).max(128)
export const submission = lessonKey.extend({
  token: response,
  answers: z.tuple([response, response]),
  attemptId: z.uuid(),
})
export type LessonKey = z.infer<typeof lessonKey>
export type Submission = z.infer<typeof submission>
export const programRequest = lessonKey
  .extend({
    languageId: z.enum(supported),
    source: z
      .string()
      .min(1)
      .max(16000)
      .refine((value) => value.trim().length > 0 && !value.includes('\0')),
    provider: z.string().max(256),
    consent: z.literal(true),
    action: z.enum(['run', 'submit']),
    attemptId: z.uuid(),
    stdin: z
      .string()
      .max(1024)
      .regex(/^[^\n\r\0]*$/),
  })
  .strict()
export type ProgramRequest = z.infer<typeof programRequest>
