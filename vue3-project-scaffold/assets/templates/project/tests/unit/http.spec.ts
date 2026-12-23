import { AxiosError, CanceledError } from 'axios'
import { expect, it } from 'vitest'
import { classifyError } from '@/http/error'

it('区分取消、超时和网络错误，保留业务错误数据供 API 解析', () => {
  expect(classifyError(new CanceledError())).toMatchObject({ kind: 'cancelled' })
  expect(classifyError(new AxiosError('timeout', 'ECONNABORTED'))).toMatchObject({
    kind: 'timeout',
  })
  expect(classifyError(new AxiosError('private', 'ERR_NETWORK', undefined, {}))).toMatchObject({
    kind: 'network',
    message: 'network',
  })
  const payload = { reason: 'validation' }
  const failure = classifyError({ isAxiosError: true, response: { status: 422, data: payload } })
  expect(failure).toMatchObject({ kind: 'http', status: 422, payload })
  expect(classifyError(failure)).toBe(failure)
})
