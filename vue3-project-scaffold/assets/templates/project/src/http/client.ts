import axios from 'axios'
import { installInterceptors } from './interceptors'

export function createClient(getLanguage: () => string) {
  const client = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    timeout: 15000,
    headers: { Accept: 'application/json' },
  })

  installInterceptors(client, getLanguage)

  return client
}
