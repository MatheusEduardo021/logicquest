import 'dotenv/config'
import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { connectDatabase } from '../../src/infrastructure/database/client.server'

test('jornada pública, seleção persistente e projeção de progresso por jogador', async ({
  page,
  browser,
  baseURL,
}) => {
  const db = connectDatabase()
  const email = randomUUID() + '@example.invalid'
  const languageId = 'teste-' + randomUUID().slice(0, 8)
  const languageName = 'Linguagem ' + languageId
  const visitor = await browser.newContext({ baseURL })
  try {
    const anonymous = await visitor.newPage()
    for (const path of ['/dashboard', '/linguagens', '/mapa', '/perfil']) {
      await anonymous.goto(path)
      await expect(anonymous).toHaveURL(/\/entrar$/)
    }
    await page.goto('/')
    await page.screenshot({ path: '.local/home.png', fullPage: true })
    await page.getByRole('button', { name: 'Estratégias avançadas' }).click()
    await expect(page.locator('figcaption')).toContainText(
      'Estratégias avançadas · Expert',
    )
    await expect(
      page.getByRole('heading', { name: 'Capítulos da jornada' }),
    ).toBeVisible()
    await expect(
      page.getByLabel('Linguagens disponíveis').getByText('Python'),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Começar a aprender' }).click()
    await page.getByLabel('Nome do jogador').fill('Viajante')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha').fill(randomUUID())
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await page.screenshot({ path: '.local/dashboard.png', fullPage: true })
    await page.getByRole('link', { name: 'Escolher linguagem' }).click()
    await page.getByRole('button', { name: 'Escolher Python' }).click()
    await expect(page).toHaveURL(/\/mapa$/)
    await expect(page.locator('.nodes li')).toHaveCount(100)
    await page.screenshot({ path: '.local/map.png' })
    await page.locator('#nivel-1 summary').click()
    await expect(
      page.getByText('Ordenar instruções para percorrer um caminho'),
    ).toBeVisible()
    await expect(page.locator('#nivel-2')).toContainText('Bloqueado')
    const owner = await db.user.findUniqueOrThrow({ where: { email } })
    await expect
      .poll(
        async () =>
          (
            await db.userLanguageProgress.findUniqueOrThrow({
              where: {
                userId_languageId: { userId: owner.id, languageId: 'python' },
              },
            })
          ).viewedLevelNumber,
      )
      .toBe(1)
    await db.programmingLanguage.create({
      data: {
        id: languageId,
        name: languageName,
        challenges: {
          create: [1, 2, 3].map((levelNumber) => ({
            levelNumber,
            prompt: 'Teste',
            theory: 'Teste',
            example: 'Teste',
            starterCode: '1 ____ 1',
            missingToken: '+',
            cases: {
              create: [0, 1].map((position) => ({
                position,
                input: String(position),
                expectedOutput: String(position + 1),
              })),
            },
            hints: ['Some os valores.', 'Use a adição.'],
            xp: 30,
          })),
        },
      },
    })
    await page.getByRole('link', { name: 'Linguagens', exact: true }).click()
    await page.getByRole('button', { name: 'Escolher ' + languageName }).click()
    await expect(page.locator('#nivel-1')).toContainText('Disponível')
    const scope = { userId: owner.id, languageId }
    await db.$transaction([
      db.userProgress.create({
        data: {
          ...scope,
          levelNumber: 1,
          accessedAt: new Date('2026-01-01T10:00:00Z'),
          completedAt: new Date('2026-01-01T10:15:00Z'),
        },
      }),
      db.userProgress.create({
        data: {
          ...scope,
          levelNumber: 2,
          accessedAt: new Date('2026-01-01T10:16:00Z'),
        },
      }),
      db.challengeSubmission.create({
        data: {
          ...scope,
          levelNumber: 1,
          code: 'teste',
          score: 10,
          feedback: {},
          passed: true,
        },
      }),
      db.experienceHistory.create({
        data: { userId: owner.id, eventKey: 'teste', amount: 130 },
      }),
      db.userAchievement.create({
        data: { userId: owner.id, achievementId: 'first-win' },
      }),
    ])
    await page.reload()
    await expect(page.locator('#nivel-1')).toContainText('Concluído')
    await expect(page.locator('#nivel-2')).toContainText('Em andamento')
    await page.getByRole('link', { name: 'Painel', exact: true }).click()
    await expect(page.getByText('Nível 2 · 130 XP')).toBeVisible()
    await page.getByRole('link', { name: 'Continuar no mapa' }).click()
    await expect(page).toHaveURL(/\/mapa#nivel-2$/)
    await expect(page.locator('#nivel-2 details p')).toBeVisible()
    await page.getByRole('link', { name: 'Perfil', exact: true }).click()
    await expect(page.getByText(/Primeira vitória/)).toBeVisible()
    await expect(page.getByText(/10 pontos/)).toBeVisible()
    await expect(page.getByText('100%', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Linguagens', exact: true }).click()
    await page.getByRole('button', { name: 'Escolher Python' }).click()
    await expect(page).toHaveURL(/\/mapa$/)
    await expect(page.locator('.page-title')).toContainText('PYTHON')
    await expect(page.locator('#nivel-1')).not.toContainText('Concluído')
    await page.reload()
    await page.getByRole('link', { name: 'Painel', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Python' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Continuar no mapa' }),
    ).toHaveAttribute('href', '/mapa#nivel-1')
    await page.setViewportSize({ width: 375, height: 812 })
    await page.getByRole('button', { name: 'Tema claro' }).click()
    for (const route of [
      '/',
      '/dashboard',
      '/linguagens',
      '/mapa',
      '/perfil',
    ]) {
      await page.goto(route)
      await expect(
        page.getByRole('button', { name: 'Tema claro' }),
      ).toHaveAttribute('aria-pressed', 'true')
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route,
      ).toBe(true)
    }
    expect(await db.userProgress.count({ where: scope })).toBe(2)
  } finally {
    await visitor.close()
    try {
      await db.user.deleteMany({ where: { email } })
      await db.challenge.deleteMany({ where: { languageId } })
      await db.programmingLanguage.deleteMany({ where: { id: languageId } })
    } finally {
      await db.$disconnect()
    }
  }
})
