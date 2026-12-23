export type Scenario = 'success' | 'empty' | 'error' | 'slow'
export type Result = { status: number; body?: unknown }
export type Context = {
  id?: string
  role: string
  request: Request
  query: URLSearchParams
  scenario: Scenario
}
export type MockHandler = {
  (input: Context): Result | Promise<Result>
  matchesID?: (id: string) => boolean
}
