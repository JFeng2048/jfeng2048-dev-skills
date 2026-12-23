import { expect, it } from 'vitest'

const sources = import.meta.glob(['/src/api/**/*.ts', '/src/stores/**/*.ts'])

it('按模块组织 API 和 Store，API 契约使用 types.ts', () => {
  const modules = new Set<string>()
  for (const path of Object.keys(sources)) {
    if (/\.(spec|test)\.ts$/.test(path)) continue
    const match = path.match(/^(\/src\/(?:api|stores)\/[^/]+)\/(.+)$/)
    expect(match, path).not.toBeNull()
    expect(path, path).not.toMatch(/\/type\.ts$/)
    modules.add(match![1]!)
  }
  for (const dir of modules) {
    expect(sources, dir).toHaveProperty([dir + '/index.ts'])
    if (dir.startsWith('/src/api/')) expect(sources, dir).toHaveProperty([dir + '/types.ts'])
  }
})
