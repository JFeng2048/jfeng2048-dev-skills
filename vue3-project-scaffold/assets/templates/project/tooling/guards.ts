import type { Plugin } from 'vite'

// Check the actual module graph, including lazy chunks. No source-text matching.
export function productionGuards(pending: boolean): Plugin {
  let root = ''
  return {
    name: 'production-boundaries',
    apply: 'build',
    configResolved(config) {
      root = config.root.replaceAll('\\', '/') + '/'
    },
    generateBundle(_, bundle) {
      const local = (id: string) => id.replaceAll('\\', '/').split('?')[0] ?? ''
      let includesMocks = false
      const visited = new Set<string>()
      const visiting = new Set<string>()
      const visit = (id: string, stack: string[]) => {
        if (!local(id).startsWith(root + 'src/') || visited.has(id)) return
        if (visiting.has(id)) this.error('Circular import: ' + [...stack, id].join(' -> '))
        visiting.add(id)
        for (const child of this.getModuleInfo(id)?.importedIds ?? []) visit(child, [...stack, id])
        visiting.delete(id)
        visited.add(id)
      }
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const id of Object.keys(chunk.modules)) {
          const path = local(id)
          if (!path.startsWith(root)) continue
          const relative = path.slice(root.length)
          if (/^(mock\/)?tests\//.test(relative)) this.error('Test module in application: ' + id)
          if (relative.startsWith('mock/')) {
            if (!pending) this.error('Unexpected mock: ' + id)
            includesMocks = true
          }
          if (relative.startsWith('mock/') && /\.(vue|s?css|less)$/.test(relative))
            this.error('Mock must only provide API responses: ' + id)
          visit(id, [])
        }
      }
      if (includesMocks) this.info('Mock modules included. Check mock/routes.ts before publishing.')
    },
  }
}
