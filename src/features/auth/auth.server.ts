import 'dotenv/config'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from '@better-auth/prisma-adapter'
import { randomUUID } from 'node:crypto'
import { connectDatabase } from '../../infrastructure/database/client.server'
import { sendResetMail } from './mail.server'
export function authOrigin() {
  const url = new URL(process.env.BETTER_AUTH_URL || 'http://localhost:3000')
  if (
    url.protocol !== 'https:' &&
    !(
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    )
  )
    throw new Error('Configure HTTPS para o endereço público.')
  return url.origin
}
function configureAuth() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret || secret.length < 32)
    throw new Error('Configure BETTER_AUTH_SECRET (mínimo de 32 caracteres).')
  const origin = authOrigin()
  const db = connectDatabase().$extends({
    query: {
      user: {
        create({ args, query }) {
          args.data.profile = {
            create: { displayName: args.data.name || 'Jogador' },
          }
          return query(args)
        },
      },
    },
  })
  return betterAuth({
    appName: 'LogicQuest',
    baseURL: origin,
    secret,
    database: prismaAdapter(db, { provider: 'postgresql', transaction: true }),
    advanced: {
      database: { generateId: () => randomUUID() },
      ipAddress: { ipAddressHeaders: ['x-logicquest-peer'] },
      useSecureCookies: origin.startsWith('https:'),
      defaultCookieAttributes: { sameSite: 'lax', httpOnly: true },
    },
    session: {
      expiresIn: 7 * 86400,
      updateAge: 86400,
      cookieCache: { enabled: false },
    },
    verification: { storeIdentifier: 'hashed' },
    rateLimit: {
      enabled: true,
      storage: 'database',
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-up/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 60, max: 4 },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 900,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, token }) {
        const link = new URL('/redefinir', origin)
        link.hash = new URLSearchParams({ token }).toString()
        await sendResetMail(user.email, link.href).catch(() => {
          console.error('Falha na entrega do e-mail de recuperação pelo SMTP.')
        })
      },
    },
  })
}
let instance: ReturnType<typeof configureAuth> | undefined
export function getAuth() {
  return (instance ??= configureAuth())
}
