import 'dotenv/config'
import process from 'node:process'
import { httpServer } from './http.mjs'

process.env.NODE_ENV = 'production'
const {
  HOST = '127.0.0.1',
  PORT = '3000',
  DATABASE_URL,
  BETTER_AUTH_URL,
  BETTER_AUTH_SECRET,
} = process.env
if (!DATABASE_URL || !BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32)
  throw new Error(
    'Defina DATABASE_URL e BETTER_AUTH_SECRET (mínimo de 32 caracteres).',
  )
if (!Number.isInteger(Number(PORT)) || Number(PORT) < 1 || Number(PORT) > 65535)
  throw new Error('Porta inválida.')
const { default: app } = await import('../dist/server/server.js')
const server = httpServer(app, BETTER_AUTH_URL || 'http://localhost:3000')
server.listen(Number(PORT), HOST, () =>
  process.stdout.write('LogicQuest em ' + HOST + ':' + PORT + '\n'),
)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => server.close(() => process.exit(0)))
