import { routes } from './routes.ts'
import type { Scenario } from './types.ts'

export function readScenario(value = 'success'): Scenario {
  if (value === 'success' || value === 'slow' || value === 'error' || value === 'empty')
    return value
  throw new Error('Unknown MOCK_SCENARIO')
}

export async function dispatch(request: Request, scenario: Scenario): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url)
  const key = `${request.method} ${pathname}`
  const handler = routes.get(key)
  const headers = { 'Cache-Control': 'no-store', 'X-Data-Source': 'mock' }
  if (!handler) {
    return Response.json({ message: 'No mock registered for ' + key }, { status: 404, headers })
  }
  if (scenario === 'slow') await new Promise((resolve) => setTimeout(resolve, 1500))
  request.signal.throwIfAborted()
  try {
    const { status, body } = await handler({ request, query: searchParams, scenario })
    if (body === undefined || status === 204) return new Response(null, { status, headers })
    return Response.json(body, { status, headers })
  } catch {
    return Response.json({ message: 'Mock handler failed' }, { status: 500, headers })
  }
}
