import { defineConfig } from '@playwright/test'
import base from '../playwright.config'

const baseURL = 'http://127.0.0.1:4174'
export default defineConfig({
  ...base,
  testDir: './tests',
  testMatch: '**/prototype.spec.ts',
  use: { ...base.use, baseURL },
  webServer: {
    cwd: process.cwd(),
    command: 'pnpm preview:mock --host 127.0.0.1 --port 4174 --strictPort',
    url: baseURL,
  },
})
