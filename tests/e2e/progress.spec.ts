import 'dotenv/config'
import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { connectDatabase } from '../../src/infrastructure/database/client.server'

test('abre a missão, corrige um erro e libera somente o próximo nível da trilha', async ({
  page,
}) => {
  const db = connectDatabase()
  const email = randomUUID() + '@example.invalid'
  try {
    await page.goto('/missao/python/1')
    await expect(page).toHaveURL(/\/entrar$/)
    await page.goto('/cadastro')
    await page.getByLabel('Nome do jogador').fill('Explorador')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha').fill(randomUUID())
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.getByRole('link', { name: 'Escolher linguagem' }).click()
    await page.getByRole('button', { name: 'Escolher Python' }).click()
    await expect(page.locator('#nivel-1')).toContainText('Disponível')
    await page.goto('/missao/python/26')
    await expect(page).toHaveURL(/\/mapa$/)
    await page.locator('#nivel-1 summary').click()
    await page.getByRole('link', { name: 'Abrir missão' }).click()
    await expect(page.getByText('Complete o trecho em Python')).toBeVisible()
    await page.screenshot({ path: '.local/mission.png', fullPage: true })
    await page.getByRole('button', { name: 'Mostrar dica 1 de 2' }).click()
    await expect(
      page.getByRole('button', { name: 'Mostrar dica 2 de 2' }),
    ).toBeVisible()
    const fields = page.getByPlaceholder('Resultado')
    await page.getByRole('radio', { name: '*', exact: true }).check()
    await fields.nth(0).fill('8')
    await fields.nth(1).fill('0')
    await page.getByRole('button', { name: 'Verificar resposta' }).click()
    await expect(page.getByRole('status')).toContainText(
      '1 de 2 casos corretos',
    )
    await page.goto('/missao/python/2')
    await expect(page).toHaveURL(/\/mapa$/)
    await expect(page.locator('#nivel-1')).toContainText('Em andamento')
    await page.goto('/missao/python/1')
    await page.getByRole('radio', { name: '*', exact: true }).check()
    await fields.nth(0).fill('8')
    await fields.nth(1).fill('9')
    await page.getByRole('button', { name: 'Verificar resposta' }).click()
    await expect(page.getByRole('status')).toContainText('Missão concluída')
    await page.getByRole('link', { name: 'Próxima missão' }).click()
    await expect(page).toHaveURL(/\/missao\/python\/2$/)
    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Saída no console' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Linguagens', exact: true }).click()
    await page.getByRole('button', { name: 'Escolher Java' }).first().click()
    await expect(page.locator('.page-title')).toContainText('JAVA')
    await expect(page.locator('#nivel-2')).toContainText('Bloqueado')
    await page.goto('/missao/python/2')
    await expect(page).toHaveURL(/\/mapa$/)
    await page.goto('/missao/java/1')
    await expect(
      page.getByText('Complete o trecho em Java', { exact: true }),
    ).toBeVisible()
    await page.setViewportSize({ width: 375, height: 812 })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await page.getByRole('link', { name: 'Perfil', exact: true }).click()
    await expect(page.getByText('50%', { exact: true })).toBeVisible()
    await expect(page.getByText('Python · 1/100')).toBeVisible()
  } finally {
    try {
      await db.user.deleteMany({ where: { email } })
    } finally {
      await db.$disconnect()
    }
  }
})
