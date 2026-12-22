import type { IncomingMessage } from 'node:http'

export type Scenario = 'success' | 'empty' | 'error' | 'slow'
export type MockHandler = (input: {
  request: IncomingMessage
  query: URLSearchParams
  scenario: Scenario
}) => { status: number; body: unknown } | Promise<{ status: number; body: unknown }>
