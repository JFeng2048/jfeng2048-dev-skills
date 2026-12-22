import { defineConfig, loadEnv, mergeConfig } from 'vite'
import app from '../vite.config.ts'
import { mockApi } from './devServer.ts'

export default defineConfig(({ command, mode, isPreview }) => {
  if (command !== 'serve' || isPreview || mode !== 'mock') {
    throw new Error('This configuration is only for pnpm dev:mock')
  }
  const { MOCK_SCENARIO } = loadEnv(mode, process.cwd(), 'MOCK_')
  return mergeConfig(app, {
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api') },
    plugins: [mockApi(MOCK_SCENARIO)],
    server: { proxy: {} },
  })
})
