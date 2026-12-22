import { setTimeout as delay } from 'node:timers/promises'
import type { Plugin } from 'vite'
import { routes } from './routes.ts'
import type { Scenario } from './types.ts'

const apiPath = '^/api(?:/|\\?|$)'

function readScenario(value = 'success'): Scenario {
  if (value === 'success' || value === 'slow' || value === 'error' || value === 'empty')
    return value
  throw new Error('Unknown MOCK_SCENARIO')
}

export function mockApi(value?: string): Plugin {
  const scenario = readScenario(value)
  const isApi = new RegExp(apiPath)
  return {
    name: 'local-api',
    apply: 'serve',
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        const raw = req.url ?? '/'
        if (!isApi.test(raw)) return next()
        const [path, query] = raw.split(/\?(.*)/s)
        const key = `${req.method} ${path}`
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('X-Data-Source', 'mock')
        const handler = routes.get(key)
        if (!handler) {
          res.statusCode = 404
          res.end(JSON.stringify({ message: 'No mock registered for ' + key }))
          return
        }
        try {
          if (scenario === 'slow') await delay(1500)
          if (res.destroyed) return
          const result = await handler({
            request: req,
            query: new URLSearchParams(query),
            scenario,
          })
          res.statusCode = result.status
          res.end(JSON.stringify(result.body))
        } catch {
          res.statusCode = 500
          res.end(JSON.stringify({ message: 'Mock handler failed' }))
        }
      })
    },
  }
}
