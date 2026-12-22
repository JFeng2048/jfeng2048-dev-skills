import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, mergeConfig } from 'vite'
import app from '../vite.config.ts'
import { mockApi } from './devServer.ts'
import { readScenario } from './dispatch.ts'
import { storageMode } from './storage.ts'

export default defineConfig(({ command, mode }) => {
  if (mode !== 'mock') throw new Error('Use dev:mock or build:mock')
  const env = loadEnv(mode, process.cwd(), 'MOCK_')
  const scenario = readScenario(env.MOCK_SCENARIO)
  const storage = storageMode(env.MOCK_STORAGE)
  const review = env.MOCK_REVIEW === 'true'
  const browser = command === 'build' || review || storage !== 'memory'
  const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))
  const alias = []
  if (browser) alias.push({ find: /^@\/http\/client$/, replacement: file('./browserClient.ts') })
  if (review) alias.push({ find: /^@\/App\.vue$/, replacement: file('./review/ReviewRoot.vue') })
  return mergeConfig(app, {
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api'),
      'import.meta.env.MOCK_SCENARIO': JSON.stringify(scenario),
      'import.meta.env.MOCK_STORAGE': JSON.stringify(storage),
    },
    plugins: command === 'serve' ? [mockApi(scenario, browser)] : [],
    resolve: { alias },
    ...(command === 'build' ? { base: './', build: { outDir: 'dist-mock' } } : {}),
  })
})
