import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { AxiosAdapter } from 'axios'
import { createClient } from '@/http/client'
import { routes } from '../routes'
import { settings } from '../settings'

const original = new Map(routes)
const initial = { ...settings }
const base = 'https://api.example.test/v2'
const network = vi.fn<AxiosAdapter>(async (config) => ({
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
  data: 'real',
}))

beforeEach(() => {
  vi.stubEnv('VITE_API_BASE_URL', base)
  routes.clear()
  settings.scenario = 'success'
  settings.delay = 0
  network.mockClear()
})
afterEach(() => {
  vi.unstubAllEnvs()
  Object.assign(settings, initial)
  routes.clear()
  original.forEach((value, key) => routes.set(key, value))
})

function setup() {
  const client = createClient(() => 'en')
  client.defaults.adapter = network
  return client
}

it('同一客户端按操作交接，删除 A 后 B 仍被模拟，最后一个删除后全部走网络', async () => {
  routes.set('GET /items', () => ({ status: 200, body: 'local' }))
  routes.set('POST /items', async ({ request, query }) => ({
    status: 201,
    body: {
      input: await request.json(),
      lang: request.headers.get('Accept-Language'),
      q: query.get('q'),
    },
  }))
  const client = setup()
  expect((await client.get('/items')).data).toBe('local')
  expect(network).not.toHaveBeenCalled()
  routes.delete('GET /items')
  const [a, b] = await Promise.all([
    client.get('/items', { params: { page: 2 } }),
    client.post('/items?q=x', { n: 0 }),
  ])
  expect(a.data).toBe('real')
  expect(b.headers['x-data-source']).toBe('mock')
  expect(b.data).toEqual({ input: { n: 0 }, lang: 'en', q: 'x' })
  expect(network).toHaveBeenCalledTimes(1)
  routes.delete('POST /items')
  expect((await client.post('/items')).data).toBe('real')
  expect(network).toHaveBeenCalledTimes(2)
})

it('仅匹配目标 API 的同源同前缀路径，精确路径优先于动态 ID', async () => {
  const client = setup()
  const detail = Object.assign(({ id }: { id?: string }) => ({ status: 200, body: { id } }), {
    matchesID: (id: string) => id !== 'summary',
  })
  routes.set('GET /items/{id}', detail)
  routes.set('GET /items/summary', () => ({ status: 200, body: 'summary' }))
  expect((await client.get(base + '/items/a%20b')).data).toEqual({ id: 'a b' })
  expect((await client.get('/items/summary')).data).toBe('summary')
  routes.delete('GET /items/summary')
  expect((await client.get('/items/summary')).data).toBe('real')
  expect((await client.get('https://elsewhere.example.test/v2/items/3')).data).toBe('real')
  expect((await client.get('https://api.example.test/v20/items/3')).data).toBe('real')
  expect((await client.patch('/items/3')).data).toBe('real')
  expect(network).toHaveBeenCalledTimes(4)
})

it('真实请求失败不回退，Mock 失败和未找到也不触发网络请求', async () => {
  const client = setup()
  routes.set('POST /items', () => ({ status: 404, body: 'missing' }))
  network.mockRejectedValueOnce(new Error('offline'))
  await expect(client.get('/items')).rejects.toThrow('offline')
  await expect(client.post('/items')).rejects.toMatchObject({ response: { status: 404 } })
  settings.scenario = 'error'
  await expect(client.post('/items')).rejects.toMatchObject({ response: { status: 503 } })
  expect((await client.get('/items')).data).toBe('real')
  expect(network).toHaveBeenCalledTimes(2)
})
