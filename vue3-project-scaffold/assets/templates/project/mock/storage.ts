export type StorageMode = 'memory' | 'session' | 'local'

export function storageMode(value = 'memory'): StorageMode {
  if (value === 'memory' || value === 'local' || value === 'session') return value
  throw new Error('MOCK_STORAGE must be memory, session or local')
}

// Storage is scoped to this app and schema version. Never clear unrelated browser data.
export function createStore<T>(
  key: string,
  seed: T,
  valid: (value: unknown) => value is T,
  mode: StorageMode = 'memory',
) {
  let store: Storage | undefined
  let state = structuredClone(seed)
  try {
    if (mode === 'session') store = window.sessionStorage
    if (mode === 'local') store = window.localStorage
    const saved = store?.getItem(key)
    if (saved) {
      const parsed: unknown = JSON.parse(saved)
      if (valid(parsed)) state = parsed
    }
  } catch {
    console.warn('Mock storage unavailable or invalid. Using initial data.')
  }
  function save(value: T) {
    state = structuredClone(value)
    try {
      store?.setItem(key, JSON.stringify(state))
    } catch {
      console.warn('Mock write kept in memory only.')
    }
  }
  return {
    read: () => structuredClone(state),
    save,
    reset() {
      state = structuredClone(seed)
      try {
        store?.removeItem(key)
      } catch {
        console.warn('Could not clear the stored demo snapshot.')
      }
    },
  }
}
