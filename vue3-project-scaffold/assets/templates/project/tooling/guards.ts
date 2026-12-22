import type { Plugin } from 'vite'

// Check the actual module graph, including lazy chunks. No source-text matching.
export function productionGuards(): Plugin {
  let root = ''
  return {
    name: 'production-boundaries',
    apply: (_, env) => env.command === 'build' && env.mode !== 'mock',
    configResolved(config) {
      root = config.root.replaceAll('\\', '/') + '/'
    },
    generateBundle(_, bundle) {
      const local = (id: string) => id.replaceAll('\\', '/').split('?')[0] ?? ''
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
          if (path.startsWith(root) && /^(mock|tests)\//.test(path.slice(root.length)))
            this.error('Demo or test module in application: ' + id)
          visit(id, [])
        }
      }
    },
  }
}
