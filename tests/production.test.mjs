import 'dotenv/config'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readdir, stat } from 'node:fs/promises'
import { httpServer } from '../scripts/http.mjs'
import app from '../dist/server/server.js'
const { fetch } = globalThis
test('servidor de produção protege dados privados, restringe a origem e entrega arquivos versionados', async (t) => {
  const server = httpServer(app, 'http://localhost:3000')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const page = await fetch(url)
  assert.equal(page.status, 200)
  assert.match(page.headers.get('cache-control'), /no-store/)
  assert.match(
    page.headers.get('content-security-policy'),
    /frame-ancestors 'none'/,
  )
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(
    (
      await fetch(url + '/api/auth/sign-out', {
        method: 'POST',
        headers: { Origin: 'https://example.invalid' },
      })
    ).status,
    403,
  )
  assert.equal(
    (
      await fetch(url + '/api/auth/sign-out', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
        body: 'x'.repeat(131073),
      })
    ).status,
    413,
  )
  const html = await page.text()
  const nonce = page.headers
    .get('content-security-policy')
    .match(/'nonce-([^']+)'/)?.[1]
  assert.ok(nonce)
  assert.ok(html.includes('nonce="' + nonce + '"'))
  const css = html.match(/href="([^"]+\.css)"/)?.[1]
  assert.ok(css)
  const style = await fetch(url + css)
  assert.equal(style.status, 200)
  assert.match(style.headers.get('cache-control'), /immutable/)
  assert.doesNotMatch(html, /SourceEditor-/)
  const files = await readdir('dist/client/assets')
  for (const file of files.filter((f) => f.endsWith('.js')))
    assert.ok((await stat('dist/client/assets/' + file)).size < 500000, file)
})
