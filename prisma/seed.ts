import 'dotenv/config'
import { connectDatabase } from '../src/infrastructure/database/client.server'
import { levels } from './catalog'
import { seedLessons } from './lessons/seed'
import { restoreRewards } from '../src/infrastructure/database/rewards.server'
const db = connectDatabase()
const chapters = [
  ['fundamentos', 'Iniciante', 'Primeiros passos'],
  ['sequencias', 'Mediano', 'Sequências e funções'],
  ['estruturas', 'Intermediário', 'Estruturas e algoritmos'],
  ['estrategias', 'Expert', 'Estratégias avançadas'],
] as const
try {
  await db.$transaction(
    async (tx) => {
      for (const [id, name, description] of [
        [
          'java',
          'Java',
          'Organize soluções em classes e métodos com tipos explícitos.',
        ],
        [
          'javascript',
          'JavaScript',
          'Explore funções, objetos e a linguagem da web.',
        ],
        [
          'csharp',
          'C#',
          'Combine tipos, coleções e orientação a objetos no .NET.',
        ],
        [
          'python',
          'Python',
          'Escreva algoritmos com sintaxe concisa e listas versáteis.',
        ],
        [
          'typescript',
          'TypeScript',
          'Expresse contratos e tipos sobre a sintaxe do JavaScript.',
        ],
      ] as const) {
        await tx.programmingLanguage.upsert({
          where: { id },
          create: { id, name, description },
          update: { name, description },
        })
      }
      for (const [index, [id, name, title]] of chapters.entries()) {
        const position = index + 1
        await tx.difficulty.upsert({
          where: { id: position },
          create: { id: position, name },
          update: { name },
        })
        const chapter = { title, position, difficultyId: position }
        await tx.chapter.upsert({
          where: { id },
          create: { id, ...chapter },
          update: chapter,
        })
        for (const [offset, [levelTitle, objective]] of levels[
          index
        ]!.entries()) {
          const number = index * 25 + offset + 1
          const data = { chapterId: id, title: levelTitle, objective }
          await tx.level.upsert({
            where: { number },
            create: { number, ...data },
            update: data,
          })
        }
      }
      await seedLessons(tx)
      for (const [id, name, description] of [
        [
          'first-run',
          'Primeira execução',
          'Execute um programa sem erros no editor.',
        ],
        ['first-win', 'Primeira vitória', 'Conclua um desafio.'],
        ['ten-wins', 'Dez vitórias', 'Conclua dez desafios.'],
        [
          'chapter',
          'Capítulo completo',
          'Conclua todos os níveis de um capítulo.',
        ],
        ['quarter', 'Um quarto da jornada', 'Conclua 25 desafios.'],
        [
          'streak-five',
          'Ritmo de estudo',
          'Estude por cinco dias consecutivos.',
        ],
        [
          'mastery',
          'Domínio da linguagem',
          'Conclua os 100 níveis de uma linguagem.',
        ],
      ] as const) {
        await tx.achievement.upsert({
          where: { id },
          create: { id, name, description },
          update: { name, description },
        })
      }
      await restoreRewards(tx)
    },
    { timeout: 180000 },
  )
} finally {
  await db.$disconnect()
}
