import type { MockHandler } from './types.ts'

// Register only the current project's endpoints. Keep keys, roles and payloads project-specific.
export const routes = new Map<string, MockHandler>()
export const roles: string[] = []
export const resets: Array<() => void> = []

export function register(collection: { routes: Map<string, MockHandler>; reset: () => void }) {
  for (const [key, handler] of collection.routes) {
    if (routes.has(key)) throw new Error('Duplicate mock route: ' + key)
    routes.set(key, handler)
  }
  resets.push(collection.reset)
}
