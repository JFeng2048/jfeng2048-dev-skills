import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { productionGuards } from './tooling/guards.ts'

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'MOCK_')
  const pending = existsSync(file('./mock/routes.ts'))
  const review = pending && env.MOCK_REVIEW === 'true'
  const alias = []
  if (pending)
    alias.push({ find: /^@\/http\/client$/, replacement: file('./mock/browserClient.ts') })
  if (review)
    alias.push({ find: /^@\/App\.vue$/, replacement: file('./mock/review/ReviewRoot.vue') })
  alias.push({ find: '@', replacement: file('./src') })

  return {
    plugins: [vue(), productionGuards(pending, review)],
    resolve: { alias },
    define: {
      'import.meta.env.MOCK_SCENARIO': JSON.stringify(env.MOCK_SCENARIO ?? 'success'),
      'import.meta.env.MOCK_STORAGE': JSON.stringify(env.MOCK_STORAGE ?? 'memory'),
    },
    test: {
      environment: 'jsdom',
      include: ['tests/{unit,components}/**/*.spec.ts', 'mock/tests/**/*.spec.ts'],
    },
  }
})
