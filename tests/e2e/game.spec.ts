import 'dotenv/config'
import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { connectDatabase } from '../../src/infrastructure/database/client.server'

test('mostra XP, troféus, posição e extrato do jogador autenticado', async ({
  page,
}) => {
  const db = connectDatabase()
  const email = randomUUID() + '@example.invalid'
  try {
    for (const route of ['/conquistas', '/ranking', '/historico']) {
      await page.goto(route)
      await expect(page).toHaveURL(/\/entrar$/)
    }
    await page.goto('/cadastro')
    await page.getByLabel('Nome do jogador').fill('Explorador')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha').fill(randomUUID())
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.getByRole('link', { name: 'Escolher linguagem' }).click()
    await page.getByRole('button', { name: 'Escolher Python' }).click()
    await expect(page.locator('#nivel-1')).toContainText('Disponível')
    await page.goto('/missao/python/1')
    await page.getByRole('radio', { name: '*', exact: true }).check()
    await page.getByPlaceholder('Resultado').nth(0).fill('8')
    await page.getByPlaceholder('Resultado').nth(1).fill('9')
    await page.getByRole('button', { name: 'Verificar resposta' }).click()
    await expect(page.getByRole('status')).toContainText('+20 XP')
    await expect(page.getByRole('status')).toContainText('Primeira vitória')
    await page.getByRole('link', { name: 'Conquistas', exact: true }).click()
    await expect(page.getByText('1 de 7 desbloqueadas')).toBeVisible()
    await expect(page.locator('[data-earned=true]')).toContainText(
      'Primeira vitória',
    )
    await page.screenshot({ path: '.local/conquistas.png', fullPage: true })
    await page.getByRole('link', { name: 'Ranking', exact: true }).click()
    await expect(page.locator('tr[data-mine=true]')).toContainText('Explorador')
    await expect(page.locator('tr[data-mine=true]')).toContainText('20')
    await expect(page.locator('body')).not.toContainText(email)
    await page.getByRole('link', { name: 'Painel', exact: true }).click()
    await expect(page.getByText('Nível 1 · 20 XP')).toBeVisible()
    await expect(page.getByText('80 XP para o próximo nível')).toBeVisible()
    await page.getByRole('link', { name: 'Perfil', exact: true }).click()
    await page.getByRole('button', { name: 'Tema claro' }).click()
    await expect(
      page.getByRole('button', { name: 'Tema claro' }),
    ).toHaveAttribute('aria-pressed', 'true')
    for (const [label, route] of [
      ['Painel', '/dashboard'],
      ['Linguagens', '/linguagens'],
      ['Mapa', '/mapa'],
      ['Conquistas', '/conquistas'],
      ['Perfil', '/perfil'],
    ] as const) {
      await page.getByRole('link', { name: label, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(route + '$'))
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
      expect(
        await page
          .locator('.world')
          .evaluate((element) => getComputedStyle(element).backgroundColor),
        route,
      ).toBe('rgb(244, 238, 223)')
    }
    await page.getByRole('link', { name: /Histórico completo/ }).click()
    await expect(page.locator('.history')).toContainText(
      'Primeira tentativa +5',
    )
    await page.setViewportSize({ width: 375, height: 812 })
    for (const route of [
      '/ranking',
      '/historico',
      '/conquistas',
      '/dashboard',
      '/perfil',
    ]) {
      await page.goto(route)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route,
      ).toBe(true)
    }
  } finally {
    try {
      await db.user.deleteMany({ where: { email } })
    } finally {
      await db.$disconnect()
    }
  }
})
