import { computed, onScopeDispose, ref, shallowRef } from 'vue'

/** Give each view its own query. A late response cannot replace a newer result. */
export function useLatestQuery<Q, T>(load: (query: Q, signal: AbortSignal) => Promise<T>) {
  const data = shallowRef<T>()
  const error = shallowRef<unknown>()
  const loading = ref(false)
  const hasLoaded = ref(false)
  const initialLoading = computed(() => loading.value && !hasLoaded.value)
  const refreshing = computed(() => loading.value && hasLoaded.value)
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
      if (current === request) {
        data.value = value
        hasLoaded.value = true
      }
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
  function reset() {
    cancel()
    data.value = undefined
    error.value = undefined
    hasLoaded.value = false
  }

  return { data, error, loading, hasLoaded, initialLoading, refreshing, run, cancel, reset }
}
