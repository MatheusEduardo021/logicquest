import type { Prisma } from '../../src/generated/prisma/client'
import { levels } from '../catalog'
import { basics } from './basics'
import { sequences } from './sequences'
import { structures } from './structures'
import { expert } from './expert'
import { languages, type Language, type Lesson } from './model'
import { syntaxHint } from './hints'
import { programs } from './programs'

const chapters = [basics, sequences, structures, expert]

export function buildChallenge(
  lesson: Lesson,
  language: Language,
  levelNumber: number,
) {
  const source = lesson.syntax[language]
  const matches = Array.from(source.matchAll(/«([^«»]+)»/g))
  const missingToken = matches[0]?.[1]
  if (!missingToken || matches.length !== 1)
    throw new Error(
      'Cada exercício precisa de exatamente uma lacuna: ' + source,
    )
  return {
    theory: lesson.theory,
    example: lesson.example,
    prompt: lesson.prompt,
    starterCode: source.replace(matches[0]![0], '____'),
    missingToken,
    hints: [lesson.hint, syntaxHint(levelNumber, language)],
    xp: 10 * Math.ceil(levelNumber / 25),
  }
}
export async function seedLessons(tx: Prisma.TransactionClient) {
  for (const [index, chapter] of chapters.entries()) {
    if (chapter.length !== levels[index]?.length)
      throw new Error('Capítulo incompleto: ' + index)
    for (const [offset, lesson] of chapter.entries()) {
      const levelNumber = index * 25 + offset + 1
      const program = programs[levelNumber]
      if (!program) throw new Error('Sem casos para o nível ' + levelNumber)
      const [inputFormat, first, second, hiddenInput, hiddenOutput] = program
      const tests = [
        {
          input: lesson.cases[0][0],
          expectedOutput: lesson.cases[0][1],
          stdin: first,
          hidden: false,
        },
        {
          input: lesson.cases[1][0],
          expectedOutput: lesson.cases[1][1],
          stdin: second,
          hidden: false,
        },
        {
          input: hiddenInput,
          expectedOutput: hiddenOutput,
          stdin: hiddenInput,
          hidden: true,
        },
      ]
      for (const languageId of languages) {
        const key = { languageId, levelNumber }
        const data = {
          ...buildChallenge(lesson, languageId, levelNumber),
          inputFormat,
        }
        await tx.challenge.upsert({
          where: { languageId_levelNumber: key },
          create: { ...key, ...data },
          update: data,
        })
        for (const [position, values] of tests.entries()) {
          const fields = { ...key, position }
          await tx.testCase.upsert({
            where: { languageId_levelNumber_position: fields },
            create: { ...fields, ...values },
            update: values,
          })
        }
      }
    }
  }
}
