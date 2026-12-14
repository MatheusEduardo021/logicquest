import { createServerFn } from '@tanstack/react-start'
import { beginLesson, readLesson, checkLesson } from './service.server'
import { lessonKey, submission, programRequest } from './validation'
import { executeProgram } from './program.server'
export const execute = createServerFn({ method: 'POST' })
  .validator(programRequest)
  .handler(({ data }) => executeProgram(data))
export const fetchLesson = createServerFn({ method: 'GET' })
  .validator(lessonKey)
  .handler(({ data }) => readLesson(data))
export const begin = createServerFn({ method: 'POST' })
  .validator(lessonKey)
  .handler(({ data }) => beginLesson(data))
export const check = createServerFn({ method: 'POST' })
  .validator(submission)
  .handler(({ data }) => checkLesson(data))
