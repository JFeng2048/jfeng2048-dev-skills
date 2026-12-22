export type Scenario = 'success' | 'empty' | 'error' | 'slow'

type Result = { status: number; body?: unknown }
export type MockHandler = (input: {
  request: Request
  query: URLSearchParams
  scenario: Scenario
}) => Result | Promise<Result>
