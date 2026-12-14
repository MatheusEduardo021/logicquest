import EmbeddedPostgres from 'embedded-postgres'
import process from 'node:process'
import console from 'node:console'
import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, writeFileSync } from 'node:fs'
import { URL } from 'node:url'
import { config } from 'dotenv'
const port = 55432
if (!existsSync('.env')) {
  const password = randomBytes(32).toString('hex')
  writeFileSync(
    '.env',
    'DATABASE_URL=postgresql://logicquest:' +
      password +
      '@127.0.0.1:' +
      port +
      '/logicquest\n',
    { flag: 'wx', mode: 0o600 },
  )
}
config({ quiet: true })
if (!process.env.BETTER_AUTH_SECRET) {
  appendFileSync(
    '.env',
    '\nBETTER_AUTH_SECRET=' + randomBytes(48).toString('hex') + '\n',
  )
}
const url = new URL(process.env.DATABASE_URL)
if (
  url.hostname !== '127.0.0.1' ||
  url.port !== String(port) ||
  url.pathname !== '/logicquest' ||
  url.username !== 'logicquest' ||
  !url.password
)
  throw new Error('db:local requer a URL local indicada no .env.example.')
const pg = new EmbeddedPostgres({
  databaseDir: '.local/postgres',
  user: 'logicquest',
  password: decodeURIComponent(url.password),
  port,
  persistent: true,
  authMethod: 'scram-sha-256',
  postgresFlags: ['-h', '127.0.0.1'],
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
})
if (!existsSync('.local/postgres/PG_VERSION')) await pg.initialise()
await pg.start()
const client = pg.getPgClient('postgres', '127.0.0.1')
try {
  await client.connect()
  const result = await client.query(
    "SELECT 1 FROM pg_database WHERE datname='logicquest'",
  )
  if (!result.rowCount) await client.query('CREATE DATABASE logicquest')
} finally {
  await client.end()
}
console.log(
  'PostgreSQL local pronto em 127.0.0.1:55432. Use Ctrl+C para encerrar.',
)
