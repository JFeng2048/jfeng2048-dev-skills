import { onScopeDispose, ref } from 'vue'

export function useUpload<T>(
  send: (file: File, signal: AbortSignal) => Promise<T>,
  validate: (file: File) => void,
) {
  const busy = ref(false)
  let current: AbortController | undefined
  function cancel() {
    current?.abort()
  }
  async function upload(file: File) {
    if (busy.value) throw new Error('Upload in progress')
    validate(file)
    const controller = new AbortController()
    current = controller
    busy.value = true
    try {
      const result = await send(file, controller.signal)
      controller.signal.throwIfAborted()
      return result
    } finally {
      current = undefined
      busy.value = false
    }
  }
  onScopeDispose(cancel)
  return { busy, upload, cancel }
}
