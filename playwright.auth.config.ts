import { defineConfig } from '@playwright/test'
import { randomBytes } from 'node:crypto'
const baseURL = 'http://127.0.0.1:3417'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60000,
  outputDir: '.local/playwright',
  use: {
    baseURL,
    channel: process.platform === 'win32' ? 'msedge' : 'chromium',
  },
  webServer: {
    command: 'pnpm start',
    url: baseURL,
    timeout: 30000,
    reuseExistingServer: false,
    env: {
      BETTER_AUTH_URL: baseURL,
      HOST: '127.0.0.1',
      PORT: '3417',
      BETTER_AUTH_SECRET: randomBytes(48).toString('hex'),
      SMTP_URL: 'smtp://127.0.0.1:25268',
      MAIL_FROM: 'LogicQuest <teste@example.invalid>',
    },
  },
})
