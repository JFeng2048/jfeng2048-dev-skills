import type { MockHandler } from './types.ts'

// Only pending operations belong here. Keys are METHOD + path relative to VITE_API_BASE_URL.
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
