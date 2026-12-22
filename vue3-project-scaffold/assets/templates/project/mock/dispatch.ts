import { roles, routes } from './routes.ts'
import type { Scenario } from './types.ts'

export function readScenario(value = 'success'): Scenario {
  if (value === 'success' || value === 'slow' || value === 'error' || value === 'empty')
    return value
  throw new Error('Unknown MOCK_SCENARIO')
}

export async function dispatch(
  request: Request,
  scenario: Scenario,
  role = roles[0] ?? '',
  delay = 0,
): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url)
  const key = `${request.method} ${pathname}`
  const match = pathname.match(/^(.*)\/([^/]+)$/)
  const exact = routes.get(key)
  const handler = exact ?? (match && routes.get(`${request.method} ${match[1]}/{id}`))
  let id: string | undefined
  try {
    if (!exact && match?.[2]) id = decodeURIComponent(match[2])
  } catch {
    return Response.json({ message: 'Invalid ID' }, { status: 400 })
  }
  const headers = { 'Cache-Control': 'no-store', 'X-Data-Source': 'mock' }
  if (!handler) {
    return Response.json({ message: 'No mock registered for ' + key }, { status: 404, headers })
  }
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
