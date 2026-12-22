import { effectScope } from 'vue'
import { expect, it } from 'vitest'
import { useLatestQuery } from '@/composables/useLatestQuery'

it('过期的响应和错误不能影响当前请求，退出时取消', async () => {
  const scope = effectScope()
  const signals: AbortSignal[] = []
  const query = scope.run(() =>
    useLatestQuery((answer: Promise<string>, signal) => {
      signals.push(signal)
      return answer
    }),
  )!

  let finish!: (answer: string) => void
  const stale = query.run(
    new Promise<string>((resolve) => {
      finish = resolve
    }),
  )
  await query.run(Promise.resolve('本页'))
  expect(signals[0]?.aborted).toBe(true)
  finish('上一页')
  await stale
  expect(query.data.value).toBe('本页')

  const failed = query.run(Promise.reject(new Error('已过期')))
  const pending = query.run(new Promise<string>(() => {}))
  await failed
  expect(query.error.value).toBeUndefined()
  expect(query.loading.value).toBe(true)
  scope.stop()
  expect(signals.at(-1)?.aborted).toBe(true)
  expect(query.loading.value).toBe(false)
  void pending
})
