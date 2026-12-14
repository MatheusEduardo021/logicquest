import { createFileRoute } from '@tanstack/react-router'
import { getRequestIP } from '@tanstack/react-start/server'
import { getAuth, authOrigin } from '../../../features/auth/auth.server'
import { smtpConfigured } from '../../../features/auth/mail.server'
import { z } from 'zod'
const email = z
  .email()
  .max(254)
  .transform((value) => value.toLowerCase())
const password = z.string().min(12).max(128)
const payloads = {
  'sign-up/email': z.object({
    name: z.string().trim().min(1).max(80),
    email,
    password,
  }),
  'sign-in/email': z.object({ email, password: z.string().min(1).max(128) }),
  'reset-password': z.object({
    newPassword: password,
    token: z.string().min(1).max(256),
  }),
  'request-password-reset': z.object({ email }),
  'sign-out': z.object({}),
}
async function handle({ request }: { request: Request }) {
  const path = new URL(request.url).pathname.slice('/api/auth/'.length)
  if (!Object.hasOwn(payloads, path)) return new Response(null, { status: 404 })
  if (request.headers.get('origin') !== authOrigin())
    return new Response(null, { status: 403 })
  if (path === 'request-password-reset' && !smtpConfigured())
    return new Response(null, { status: 503 })
  const headers = new Headers(request.headers)
  headers.set('x-logicquest-peer', getRequestIP() || '127.0.0.1')
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return new Response(null, { status: 415 })
  const reader = request.body?.getReader()
  if (!reader) return new Response(null, { status: 400 })
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 8192) {
      await reader.cancel()
      return new Response(null, { status: 413 })
    }
    chunks.push(value)
  }
  let data: unknown
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return new Response(null, { status: 400 })
  }
  const parsed = payloads[path as keyof typeof payloads].safeParse(data)
  if (!parsed.success) return new Response(null, { status: 400 })
  headers.delete('content-length')
  return getAuth().handler(
    new Request(request.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(parsed.data),
    }),
  )
}
export const Route = createFileRoute('/api/auth/$')({
  server: { handlers: { POST: handle } },
})
