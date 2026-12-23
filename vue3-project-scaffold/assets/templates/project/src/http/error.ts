import { isAxiosError, isCancel } from 'axios'
import type { FailureKind } from './types'

export class HttpError extends Error {
  constructor(
    readonly kind: FailureKind,
    readonly status?: number,
    readonly payload?: unknown,
  ) {
    super(kind)
    this.name = 'HttpError'
  }
}

export function classifyError(error: unknown): HttpError {
  if (error instanceof HttpError) return error
  if (isCancel(error)) return new HttpError('cancelled')
  if (!isAxiosError(error)) return new HttpError('unknown')
  if (error.response) return new HttpError('http', error.response.status, error.response.data)
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return new HttpError('timeout')
  return new HttpError(error.code === 'ERR_NETWORK' || error.request ? 'network' : 'unknown')
}
