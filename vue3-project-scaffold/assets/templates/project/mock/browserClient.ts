import { createClient as createBaseClient } from '../src/http/client'
import { dispatch } from './dispatch'
import { settings } from './settings'

// The static prototype uses the normal Axios interceptors but never sends API traffic.
export function createClient(getLanguage: () => string) {
  const client = createBaseClient(getLanguage)
  client.defaults.adapter = 'fetch'
  client.defaults.env = {
    ...client.defaults.env,
    fetch: (input, init) =>
      dispatch(new Request(input, init), settings.scenario, settings.role, settings.delay),
  }
  return client
}
