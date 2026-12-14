import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { setTimeout, clearTimeout } from 'node:timers'
import { URL } from 'node:url'
const { fetch } = globalThis
const require = createRequire(import.meta.url)
test(
  'o build serve a interface em português e os recursos locais',
  { timeout: 25000 },
  async (t) => {
    const vite = resolve(
      dirname(require.resolve('vite/package.json')),
      'bin/vite.js',
    )
    const server = spawn(
      process.execPath,
      [vite, 'preview', '--host', '127.0.0.1', '--port', '0'],
      {
        env: { ...process.env, NO_COLOR: '1' },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )
    const closed = once(server, 'close')
    t.after(async () => {
      server.kill()
      await closed
    })
    const origin = await new Promise((resolveOrigin, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('O preview não iniciou em 15 segundos.')),
        15000,
      )
      let output = ''
      server.stdout.on('data', (chunk) => {
        output += chunk.toString()
        const url = output.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]
        if (url) {
          clearTimeout(timeout)
          resolveOrigin(url)
        }
      })
      server.once('error', (error) => {
        clearTimeout(timeout)
        reject(error)
      })
      server.once('close', (code) => {
        clearTimeout(timeout)
        reject(new Error('Preview encerrado: ' + code))
      })
    })
    const response = await fetch(origin)
    assert.equal(response.status, 200)
    const html = await response.text()
    assert.match(html, /lang="pt-BR"/)
    assert.match(html, /<h1>Aprenda lógica/)
    assert.match(html, /Capítulos da jornada/)
    const css = html.match(/href="([^"]+\.css)"/)?.[1]
    assert.ok(css)
    assert.match(
      (await fetch(new URL(css, origin))).headers.get('content-type'),
      /text\/css/,
    )
    const scene = await fetch(new URL('/vale.png', origin))
    assert.equal(scene.status, 200)
    assert.equal(
      Buffer.from(await scene.arrayBuffer())
        .subarray(1, 4)
        .toString(),
      'PNG',
    )
  },
)
