import { createClient as createBaseClient } from '../src/http/client'
import { dispatch, matchRoute } from './dispatch'
import { settings } from './settings'

// Only a registered operation on the configured API gets a local adapter.
export function createClient(getLanguage: () => string) {
  const client = createBaseClient(getLanguage)
  const base = new URL(client.defaults.baseURL!, window.location.href)
  const prefix = base.pathname.replace(/\/+$/, '')
  const localFetch = async (input: Request | URL | string, init?: RequestInit) => {
    const request = new Request(input, init)
    const path = new URL(request.url).pathname.slice(prefix.length) || '/'
    return dispatch(request, settings.scenario, settings.role, settings.delay, path)
  }

  client.interceptors.request.use((config) => {
    const { baseURL, url, allowAbsoluteUrls } = config
    const target = new URL(client.getUri({ baseURL, url, allowAbsoluteUrls }), window.location.href)
    if (target.origin !== base.origin) return config
    if (target.pathname !== prefix && !target.pathname.startsWith(prefix + '/')) return config
    const path = target.pathname.slice(prefix.length) || '/'
    if (!matchRoute((config.method ?? 'get').toUpperCase(), path)) return config

    // Web Request needs an absolute URL even in non-browser test environments.
    if (baseURL) config.baseURL = new URL(baseURL, window.location.href).href
    config.adapter = 'fetch'
    config.env = { ...config.env, fetch: localFetch }
    return config
  })
  return client
}
