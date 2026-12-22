import { readScenario } from './dispatch'
import { roles } from './routes'
import type { Scenario } from './types'

export const settings: { scenario: Scenario; role: string; delay: number } = {
  scenario: readScenario(import.meta.env.MOCK_SCENARIO),
  role: roles[0] ?? '',
  delay: 0,
}
