import { expect, it, afterEach } from 'vitest'
import { resource } from '../resource'
import { dispatch } from '../dispatch'
import { routes } from '../routes'
import { createStore } from '../storage'

const initial = new Map(routes)
afterEach(() => {
  routes.clear()
  initial.forEach((v, k) => routes.set(k, v))
})
const request = (method: string, path: string, body?: unknown, role = 'writer') =>
  dispatch(
    new Request('http://localhost/' + path, { method, body: JSON.stringify(body) }),
    'success',
    role,
  )
it('支持字符串键、过滤、排序、分页、权限和写后重查', async () => {
  type Row = { code: string; value: number }
  const demo = resource<Row>({
    path: '/demo',
    operations: ['list', 'detail', 'create', 'update', 'delete'],
    key: 'test',
    seed: [
      { code: 'a', value: 1 },
      { code: 'b', value: 2 },
    ],
    id: (r) => r.code,
    valid: (v): v is Row =>
      !!v &&
      typeof v === 'object' &&
      'code' in v &&
      typeof v.code === 'string' &&
      'value' in v &&
      typeof v.value === 'number',
    write: (input, current) => Object.assign({}, current, input),
    query: (q) => ({
      matches: (r) => r.value >= Number(q.get('min')),
      compare: (a, b) => b.value - a.value,
    }),
    allow: (ctx) => ctx.role === 'writer' || ctx.request.method === 'GET',
  })
  demo.routes.forEach((v, k) => routes.set(k, v))
  expect((await request('POST', 'demo', { code: 'x', value: 3 })).status).toBe(201)
  expect((await request('POST', 'demo', { code: 'x', value: 3 })).status).toBe(409)
  expect((await request('PATCH', 'demo/x', { value: 4 })).status).toBe(200)
  expect(await (await request('GET', 'demo/x')).json()).toEqual({ code: 'x', value: 4 })
  expect(await (await request('GET', 'demo?min=2&page_size=1')).json()).toMatchObject({
    total: 2,
    list: [{ code: 'x', value: 4 }],
  })
  expect((await request('DELETE', 'demo/x', undefined, 'reader')).status).toBe(403)
  expect((await request('PATCH', 'demo/x', { value: false })).status).toBe(422)
  expect((await request('DELETE', 'demo/x')).status).toBe(204)
  expect((await request('GET', 'demo/x')).status).toBe(404)
  demo.reset()
  expect((await request('GET', 'demo?page=0')).status).toBe(400)
})
it('不同主键、字段、返回结构与关联删除策略无需修改通用层', async () => {
  type Row = { seq: number; enabled: boolean }
  const demo = resource<Row>({
    path: '/alternate',
    operations: ['list', 'update', 'delete'],
    key: 'other',
    seed: [{ seq: 0, enabled: true }],
    id: (r) => r.seq,
    valid: (v): v is Row =>
      !!v &&
      typeof v === 'object' &&
      'seq' in v &&
      typeof v.seq === 'number' &&
      'enabled' in v &&
      typeof v.enabled === 'boolean',
    write: (input, current) => Object.assign({}, current, input),
    beforeDelete: () => ({ status: 409, body: 'in use' }),
    respond: (result) => ({ ...result, body: { data: result.body } }),
  })
  demo.routes.forEach((v, k) => routes.set(k, v))
  expect(await (await request('PATCH', 'alternate/0', { enabled: false })).json()).toEqual({
    data: { enabled: false, seq: 0 },
  })
  expect((await request('DELETE', 'alternate/0')).status).toBe(409)
  expect((await dispatch(new Request('http://localhost/alternate'), 'error')).status).toBe(503)
  expect(
    await (await dispatch(new Request('http://localhost/alternate'), 'empty')).json(),
  ).toMatchObject({ data: { total: 0 } })
})
it.each(['memory', 'session', 'local'] as const)('%s 存储隔离和重置', (mode) => {
  const create = () =>
    createStore('suite:' + mode, [1], (v): v is number[] => Array.isArray(v), mode)
  const store = create()
  store.save([2])
  expect(create().read()).toEqual(mode === 'memory' ? [1] : [2])
  store.reset()
  expect(create().read()).toEqual([1])
})

it('只登记明确未接通的操作，不自动补全其他 CRUD', () => {
  const partial = resource<string>({
    path: '/partial',
    operations: ['detail'],
    key: 'test:partial',
    seed: ['one'],
    id: (s) => s,
    valid: (value): value is string => typeof value === 'string',
  })
  expect([...partial.routes.keys()]).toEqual(['GET /partial/{id}'])
})
