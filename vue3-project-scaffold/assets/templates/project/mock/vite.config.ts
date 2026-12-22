import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, mergeConfig } from 'vite'
import app from '../vite.config.ts'
import { mockApi } from './devServer.ts'
import { readScenario } from './dispatch.ts'

export default defineConfig(({ command, mode }) => {
  if (mode !== 'mock') throw new Error('Use dev:mock or build:mock')
  const scenario = readScenario(loadEnv(mode, process.cwd(), 'MOCK_').MOCK_SCENARIO)
  const shared = mergeConfig(app, {
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api') },
  })
  if (command === 'serve') return mergeConfig(shared, { plugins: [mockApi(scenario)] })

  // Match the client before the broader @ alias. The real config never imports mock/.
  return mergeConfig(shared, {
    base: './',
    build: { outDir: 'dist-mock' },
    define: { 'import.meta.env.MOCK_SCENARIO': JSON.stringify(scenario) },
    resolve: {
      alias: [
        {
          find: /^@\/http\/client$/,
          replacement: fileURLToPath(new URL('./browserClient.ts', import.meta.url)),
        },
      ],
    },
  })
})
