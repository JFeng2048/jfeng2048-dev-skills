import type { AxiosInstance } from 'axios'
import { classifyError } from './error'

export function installInterceptors(client: AxiosInstance, getLanguage: () => string) {
  client.interceptors.request.use((request) => {
    request.headers.set('Accept-Language', getLanguage())
    return request
  })
  client.interceptors.response.use(undefined, (error: unknown) => {
    throw classifyError(error)
  })
}
