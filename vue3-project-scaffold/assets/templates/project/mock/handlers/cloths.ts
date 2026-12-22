import catalog from '../data/cloths.json' with { type: 'json' }
import type { MockHandler } from '../types.ts'

export const listCloths: MockHandler = ({ scenario }) => {
  if (scenario === 'error') {
    return { status: 503, body: { message: 'Mock catalogue unavailable' } }
  }
  return { status: 200, body: { list: scenario === 'empty' ? [] : catalog } }
}
