import { onScopeDispose, ref, shallowRef } from 'vue'

/** Give each view its own query. A late response cannot replace a newer result. */
export function useLatestQuery<Q, T>(load: (query: Q, signal: AbortSignal) => Promise<T>) {
  const data = shallowRef<T>()
  const error = shallowRef<unknown>()
  const loading = ref(false)
  let current: AbortController | undefined

  function cancel() {
    current?.abort()
    current = undefined
    loading.value = false
  }

  async function run(query: Q) {
    current?.abort()
    const request = new AbortController()
    current = request
    loading.value = true
    error.value = undefined
    try {
      const value = await load(query, request.signal)
      if (current === request) data.value = value
    } catch (cause) {
      if (current === request) error.value = cause
    } finally {
      if (current === request) {
        current = undefined
        loading.value = false
      }
    }
  }

  onScopeDispose(cancel)
  return { data, error, loading, run, cancel }
}
