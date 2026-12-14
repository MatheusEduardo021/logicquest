import 'dotenv/config'
import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { connectDatabase } from '../../src/infrastructure/database/client.server'

test('edita, executa e envia um programa de teste para o Judge0', async ({
  page,
}) => {
  test.setTimeout(120000)
  const db = connectDatabase()
  const email = randomUUID() + '@example.invalid'
  try {
    await page.goto('/cadastro')
    await page.getByLabel('Nome do jogador').fill('Programador')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha').fill(randomUUID())
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await page.getByRole('link', { name: 'Escolher linguagem' }).click()
    await page.getByRole('button', { name: 'Escolher Python' }).click()
    await expect(page.locator('#nivel-1')).toContainText('Disponível')
    await page.goto('/missao/python/1')
    const button = (name: string) =>
      page.getByRole('button', { name, exact: true })
    await button('Editor de código').click()
    const source = page.getByLabel('Código da missão')
    await expect(source).toContainText('def resolver')
    await expect(button('Enviar resposta')).toBeDisabled()
    await button('Limpar').click()
    await expect(source).not.toContainText('resolver')
    await button('Restaurar modelo').click()
    await expect(source).toContainText('def resolver')
    await button('Caso 2').click()
    await expect(page.getByLabel('Entrada de teste')).toHaveValue('4 S A')
    await page.screenshot({ path: '.local/editor.png', fullPage: true })
    await page.setViewportSize({ width: 375, height: 812 })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await page.setViewportSize({ width: 1280, height: 920 })
    await page.getByRole('checkbox').check()
    const type = async (code: string) => {
      await source.click()
      await page.keyboard.press('Control+a')
      await page.keyboard.insertText(code)
    }
    const output = page.getByLabel('Resultado do programa')
    await type('print(1 + )')
    await button('▶ Executar').click()
    await expect(output).toContainText('SyntaxError', { timeout: 32000 })
    await expect(page.locator('.cm-lintRange-error')).toHaveCount(1)
    const program =
      'parts=input().split()\nx=int(parts[0])\nfor op in parts[1:]:\n    x=x+1 if op=="A" else 2*x\nprint(x)'
    await type(program)
    await button('▶ Executar').click()
    await expect(output.locator('pre')).toHaveText('9', { timeout: 32000 })
    await expect(output).toContainText('Primeira execução')
    const owner = await db.user.findUniqueOrThrow({ where: { email } })
    expect(
      await db.challengeSubmission.count({ where: { userId: owner.id } }),
    ).toBe(0)
    await button('Enviar resposta').click()
    await expect(output).toContainText('Missão concluída!', { timeout: 35000 })
    await expect(output).toContainText('Caso oculto · Correto')
    await expect(output).toContainText('+20 XP')
    await expect(output).toContainText('Primeira vitória')
    await expect(output).not.toContainText('5 S S A')
    expect(
      await db.challengeSubmission.findFirst({ where: { userId: owner.id } }),
    ).toMatchObject({ passed: true, score: 100, code: program })
    await page.screenshot({ path: '.local/editor-results.png', fullPage: true })
    await page.getByRole('link', { name: 'Próxima missão' }).click()
    await expect(page).toHaveURL(/\/missao\/python\/2$/)
  } finally {
    try {
      await db.user.deleteMany({ where: { email } })
    } finally {
      await db.$disconnect()
    }
  }
})
