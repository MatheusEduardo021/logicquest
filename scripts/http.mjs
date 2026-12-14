import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { fileURLToPath, URL } from 'node:url'
import { toNodeHandler } from 'srvx/node'
import { staticMiddleware } from 'srvx/static'

const dir = fileURLToPath(new URL('../dist/client/', import.meta.url))
const assets = staticMiddleware({
  dir,
  maxAge: 31536000,
  immutable: true,
  dotfiles: false,
})
const files = staticMiddleware({ dir, maxAge: 3600, dotfiles: false })
const maxRequestBodySize = 128 * 1024
export function httpServer(app, origin) {
  const url = new URL(origin)
  if (
    url.protocol !== 'https:' &&
    !(
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    )
  )
    throw new Error('Use HTTPS fora do ambiente local.')
  const handle = toNodeHandler(
    async (request) => {
      const path = new URL(request.url).pathname
      const render = () => app.fetch(request)
      if (path.startsWith('/assets/')) return assets(request, render)
      if (path === '/vale.png') return files(request, render)
      return render()
    },
    { maxRequestBodySize, trustProxy: false },
  )
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    )
    const nonce = randomBytes(18).toString('base64')
    req.headers['x-logicquest-nonce'] = nonce
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
    )
    res.setHeader('Cache-Control', 'private, no-store')
    if (!['GET', 'HEAD', 'POST'].includes(req.method))
      return res.writeHead(405).end()
    if (req.method === 'POST' && req.headers.origin !== url.origin)
      return res.writeHead(403).end()
    if (Number(req.headers['content-length']) > maxRequestBodySize)
      return res.writeHead(413).end()
    return handle(req, res)
  })
}
