import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { test, expect } from '@playwright/test'
import { SMTPServer } from 'smtp-server'
import { connectDatabase } from '../../src/infrastructure/database/client.server'

test('cadastro, sessão protegida, login, logout e recuperação pelo e-mail', async ({
  page,
  browser,
  baseURL,
}) => {
  const db = connectDatabase()
  const email = randomUUID() + '@example.invalid'
  const initial = randomUUID()
  const changed = randomUUID()
  const name = 'Jogador de teste'
  let resetLink = ''
  const smtp = new SMTPServer({
    disabledCommands: ['AUTH', 'STARTTLS'],
    onData(stream, _session, done) {
      let raw = ''
      stream.on('data', (chunk) => {
        raw += chunk.toString()
      })
      stream.on('end', () => {
        const [headers, ...parts] = raw.split(/\r?\n\r?\n/)
        const body = parts.join('\n\n')
        const decoded = headers?.match(/Content-Transfer-Encoding: base64/i)
          ? Buffer.from(body, 'base64').toString()
          : body.replace(/=\r?\n/g, '').replace(/=3D/g, '=')
        resetLink =
          decoded.match(
            /http:\/\/127\.0\.0\.1:3417\/redefinir#token=[A-Za-z0-9_-]+/,
          )?.[0] || ''
        done()
      })
    },
  })
  await new Promise<void>((resolve, reject) => {
    smtp.once('error', reject)
    smtp.listen(25268, '127.0.0.1', resolve)
  })
  const other = await browser.newContext({ baseURL })
  try {
    await page.goto('/conta')
    await expect(page).toHaveURL(/\/entrar$/)
    await page.getByRole('link', { name: 'Criar conta' }).click()
    await page.getByLabel('Nome do jogador').fill(name)
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha').fill(initial)
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByRole('heading', { name })).toBeVisible()
    const saved = await db.user.findUniqueOrThrow({
      where: { email },
      include: { profile: true, accounts: true },
    })
    expect(saved.profile?.displayName).toBe(name)
    expect(saved.accounts[0]?.password).toBeTruthy()
    expect(saved.accounts[0]?.password === initial).toBe(false)
    const cookies = await page.context().cookies()
    expect(
      cookies.some(
        (c) =>
          c.httpOnly && c.sameSite === 'Lax' && c.expires > Date.now() / 1000,
      ),
    ).toBe(true)
    await other.addCookies(cookies)
    await page.getByRole('button', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/entrar$/)
    const second = await other.newPage()
    await second.goto('/conta')
    await expect(second).toHaveURL(/\/entrar$/)
    async function login(password: string) {
      await page.goto('/entrar')
      await page.getByLabel('E-mail').fill(email)
      await page.getByLabel('Senha').fill(password)
      await page.getByRole('button', { name: 'Entrar' }).click()
    }
    await login(initial)
    await expect(page.getByRole('heading', { name })).toBeVisible()
    await other.addCookies(await page.context().cookies())
    await page.goto('/recuperar')
    await page.getByLabel('E-mail').fill(email)
    await page.getByRole('button', { name: 'Enviar link' }).click()
    await expect(page.getByRole('status')).toContainText('15 minutos')
    await expect.poll(() => Boolean(resetLink)).toBe(true)
    async function reset() {
      await page.goto(resetLink)
      await page.getByLabel('Nova senha').fill(changed)
      await page.getByRole('button', { name: 'Redefinir senha' }).click()
    }
    await reset()
    await expect(page).toHaveURL(/\/entrar\?senha=alterada$/)
    await expect(page.getByRole('note')).toContainText('Senha alterada')
    await second.goto('/conta')
    await expect(second).toHaveURL(/\/entrar$/)
    await reset()
    await expect(page.getByRole('status')).toContainText('expirado')
    await login(initial)
    await expect(page.getByRole('status')).toContainText('incorretos')
    await login(changed)
    await expect(page.getByRole('heading', { name })).toBeVisible()
    const denied = await page.request.post('/api/auth/sign-out', {
      headers: { origin: 'https://example.invalid' },
      data: {},
    })
    expect(denied.status()).toBe(403)
    resetLink = ''
    const requestReset = () =>
      page.request.post('/api/auth/request-password-reset', {
        headers: { origin: baseURL! },
        data: { email },
      })
    expect((await requestReset()).ok()).toBe(true)
    await expect.poll(() => Boolean(resetLink)).toBe(true)
    await db.verification.updateMany({
      where: { value: saved.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })
    await reset()
    await expect(page.getByRole('status')).toContainText('expirado')
    const unknown = await page.request.post(
      '/api/auth/request-password-reset',
      {
        headers: { origin: baseURL! },
        data: { email: randomUUID() + '@example.invalid' },
      },
    )
    expect(unknown.status()).toBe(200)
    await requestReset()
    expect((await requestReset()).status()).toBe(429)
  } finally {
    await other.close()
    await new Promise<void>((resolve) => smtp.close(resolve))
    try {
      const owner = await db.user.findUnique({
        where: { email },
        select: { id: true },
      })
      if (owner)
        await db.verification.deleteMany({ where: { value: owner.id } })
      await db.user.deleteMany({ where: { email } })
    } finally {
      await db.$disconnect()
    }
  }
})
