import { roles, routes } from './routes.ts'
import type { Scenario } from './types.ts'

export function readScenario(value = 'success'): Scenario {
  if (value === 'success' || value === 'slow' || value === 'error' || value === 'empty')
    return value
  throw new Error('Unknown MOCK_SCENARIO')
}

export function matchRoute(method: string, path: string) {
  const exact = routes.get(`${method} ${path}`)
  if (exact) return { handler: exact }
  const parts = path.match(/^(.*)\/([^/]+)$/)
  if (!parts) return
  const handler = routes.get(`${method} ${parts[1]}/{id}`)
  if (!handler || !parts[2]) return
  let id: string
  try {
    id = decodeURIComponent(parts[2])
  } catch {
    return { invalid: true as const }
  }
  if (!handler.matchesID || handler.matchesID(id)) return { handler, id }
}

export async function dispatch(
  request: Request,
  scenario: Scenario,
  role = roles[0] ?? '',
  delay = 0,
  path = new URL(request.url).pathname,
): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store', 'X-Data-Source': 'mock' }
  const route = matchRoute(request.method, path)
  if (!route) {
    return Response.json({ message: 'Mock route removed' }, { status: 404, headers })
  }
  const { searchParams } = new URL(request.url)
  if (route.invalid) {
    return Response.json({ message: 'Invalid ID' }, { status: 400, headers })
  }
  const { handler, id } = route
  const wait = scenario === 'slow' ? Math.max(delay, 1500) : delay
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  request.signal.throwIfAborted()
  try {
    if (scenario === 'error')
      return Response.json({ message: 'Mock service unavailable' }, { status: 503, headers })
    const { status, body } = await handler({ request, query: searchParams, scenario, role, id })
    if (body === undefined || status === 204) return new Response(null, { status, headers })
    return Response.json(body, { status, headers })
  } catch {
    return Response.json({ message: 'Mock handler failed' }, { status: 500, headers })
  }
}
