import axios from 'axios'

export function createClient(getLanguage: () => string) {
  const client = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    timeout: 15000,
    headers: { Accept: 'application/json' },
  })

  client.interceptors.request.use((request) => {
    request.headers.set('Accept-Language', getLanguage())
    return request
  })

  return client
}
