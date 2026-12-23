import { createStore, storageMode } from './storage.ts'
import type { Context, MockHandler, Result } from './types.ts'

type Query<T> = {
  matches?: (row: T) => boolean
  compare?: (a: T, b: T) => number
  page?: number
  size?: number
}
type Operation = 'list' | 'detail' | 'create' | 'update' | 'delete'
type Options<T> = {
  operations: readonly Operation[]
  matchesID?: (id: string) => boolean
  path: string
  key: string
  seed: T[]
  id: (row: T) => string | number
  valid: (row: unknown) => row is T
  write?: (input: unknown, current: T | undefined, rows: readonly T[], ctx: Context) => unknown
  query?: (params: URLSearchParams) => Query<T>
  allow?: (ctx: Context) => boolean
  beforeDelete?: (item: T, rows: readonly T[]) => Result | undefined
  respond?: (result: Result, ctx: Context) => Result
}
const failure = (status: number, message: string) => ({ status, body: { message } })

export function resource<T>(options: Options<T>) {
  const { path, id, operations } = options
  if (!operations.length) throw new Error('Remove resources with no pending operations')
  if (!options.write && operations.some((op) => op === 'create' || op === 'update'))
    throw new Error('Mock writes require a write handler')
  function validRows(value: unknown): value is T[] {
    if (!Array.isArray(value) || !value.every(options.valid)) return false
    const ids = value.map((row) => String(id(row)))
    return ids.every((key) => key.length > 0) && new Set(ids).size === ids.length
  }
  if (!validRows(options.seed)) throw new Error('Invalid resource seed')
  const store = createStore(
    options.key,
    options.seed,
    validRows,
    typeof window === 'undefined' ? 'memory' : storageMode(import.meta.env?.MOCK_STORAGE),
  )
  async function run(ctx: Context): Promise<Result> {
    const { request, query, scenario } = ctx
    if (options.allow && !options.allow(ctx)) return failure(403, 'Forbidden')
    const method = request.method
    if (method === 'GET' && ctx.id === undefined) {
      const filter = options.query?.(query)
      const page = filter?.page ?? Number(query.get('page') ?? 1)
      const size = filter?.size ?? Number(query.get('page_size') ?? 20)
      if (
        !Number.isSafeInteger(page * size) ||
        !Number.isInteger(page) ||
        !Number.isInteger(size) ||
        page < 1 ||
        size < 1 ||
        size > 100
      )
        return failure(400, 'Invalid pagination')
      const rows =
        scenario === 'empty' ? [] : store.read().filter((row) => filter?.matches?.(row) ?? true)
      if (filter?.compare) rows.sort(filter.compare)
      return {
        status: 200,
        body: {
          list: rows.slice((page - 1) * size, page * size),
          total: rows.length,
          page,
          page_size: size,
        },
      }
    }
    let input: unknown
    if (method === 'POST' || method === 'PATCH') {
      try {
        input = await request.json()
      } catch {
        return failure(400, 'Invalid JSON')
      }
    }
    const rows = store.read()
    const index = rows.findIndex((row) => String(id(row)) === ctx.id)
    const current = rows[index]
    if (ctx.id !== undefined && current === undefined) return failure(404, 'Not found')
    if (method === 'GET') return { status: 200, body: current }
    if (method === 'DELETE' && current !== undefined) {
      const rejected = options.beforeDelete?.(current, rows)
      if (rejected) return rejected
      rows.splice(index, 1)
      store.save(rows)
      return { status: 204 }
    }
    const next = options.write!(input, current, rows, ctx)
    if (!options.valid(next) || !String(id(next))) return failure(422, 'Invalid data')
    const key = String(id(next))
    if (ctx.id !== undefined && key !== ctx.id) return failure(422, 'Immutable identifier')
    if (rows.some((row, i) => i !== index && String(id(row)) === key))
      return failure(409, 'Duplicate identifier')
    if (index < 0) rows.push(next)
    else rows[index] = next
    store.save(rows)
    return { status: index < 0 ? 201 : 200, body: next }
  }
  const handler: MockHandler = async (ctx) => {
    const result = await run(ctx)
    return options.respond?.(result, ctx) ?? result
  }
  handler.matchesID = options.matchesID
  const routes = new Map<string, MockHandler>()
  const keys: Record<Operation, string> = {
    list: 'GET ' + path,
    detail: 'GET ' + path + '/{id}',
    create: 'POST ' + path,
    update: 'PATCH ' + path + '/{id}',
    delete: 'DELETE ' + path + '/{id}',
  }
  for (const op of operations) routes.set(keys[op], handler)
  return { routes, reset: store.reset }
}
