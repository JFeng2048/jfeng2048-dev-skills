import { productionGuards } from './tooling/guards.ts'
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue(), productionGuards()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    include: ['tests/{unit,components}/**/*.spec.ts', 'mock/tests/resource.spec.ts'],
  },
})
