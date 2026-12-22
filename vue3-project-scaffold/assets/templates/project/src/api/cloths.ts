import { createClient } from '@/http/client'
import { i18n } from '@/locales'

const client = createClient(() => i18n.global.locale.value)

export type Tone = 'pine' | 'lake' | 'clay'

function readTone(item: unknown): Tone {
  if (item && typeof item === 'object' && 'tone' in item) {
    const value = item.tone
    if (value === 'pine' || value === 'lake' || value === 'clay') return value
  }
  throw new Error('Invalid cloth tone')
}

export async function listCloths(signal: AbortSignal): Promise<Tone[]> {
  const { data } = await client.get<unknown>('/cloths', { signal })
  if (!data || typeof data !== 'object' || !('list' in data) || !Array.isArray(data.list)) {
    throw new Error('Invalid cloth catalogue')
  }
  return [...new Set(data.list.map(readTone))]
}
