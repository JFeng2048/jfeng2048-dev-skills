import { listCloths } from './handlers/cloths.ts'
import type { MockHandler } from './types.ts'

export const routes = new Map<string, MockHandler>([['GET /api/cloths', listCloths]])
