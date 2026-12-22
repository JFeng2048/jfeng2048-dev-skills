import { Readable } from 'node:stream'
import type { Plugin } from 'vite'
import { dispatch } from './dispatch.ts'
import type { Scenario } from './types.ts'

export function mockApi(scenario: Scenario, browser: boolean): Plugin {
  return {
    name: 'local-api',
    apply: 'serve',
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        const raw = req.url ?? '/'
        if (!/^\/api(?:\/|\?|$)/.test(raw)) return next()
        if (browser) {
          res.statusCode = 404
          res.end('Mock requests are handled in the browser')
          return
        }
        const controller = new AbortController()
        res.once('close', () => controller.abort())
        try {
          const headers = new Headers()
          for (let i = 0; i < req.rawHeaders.length; i += 2) {
            headers.append(req.rawHeaders[i]!, req.rawHeaders[i + 1]!)
          }
          const init: RequestInit & { duplex?: 'half' } = {
            method: req.method,
            headers,
            signal: controller.signal,
          }
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            init.body = Readable.toWeb(req) as ReadableStream<Uint8Array>
            init.duplex = 'half'
          }
          const response = await dispatch(new Request('http://localhost' + raw, init), scenario)
          if (res.destroyed) return
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(await response.text())
        } catch (error) {
          if (!res.destroyed) next(error)
        }
      })
    },
  }
}
