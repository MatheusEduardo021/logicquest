import { test, expect } from '@playwright/test'

test('páginas públicas, teclado, tema e página ausente na versão de produção', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /Content Security Policy/i.test(m.text()))
      errors.push(m.text())
  })
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 810 })
    for (const path of [
      '/',
      '/entrar',
      '/cadastro',
      '/recuperar',
      '/redefinir',
    ]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + ' ' + width,
      ).toBe(true)
    }
  }
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', { name: 'Ir para o conteúdo' }),
  ).toBeFocused()
  await page.getByRole('button', { name: 'Tema claro' }).click()
  await expect(
    page.getByRole('button', { name: 'Tema claro' }),
  ).toHaveAttribute('aria-pressed', 'true')
  const response = await page.goto('/pagina-inexistente')
  expect(response?.status()).toBe(404)
  await expect(page.getByText('Página não encontrada')).toBeVisible()
  expect(errors).toEqual([])
})
