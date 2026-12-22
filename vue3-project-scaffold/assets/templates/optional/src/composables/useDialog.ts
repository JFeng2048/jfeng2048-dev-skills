import { ref, shallowRef } from 'vue'

export function useDialog<T>() {
  const element = ref<HTMLDialogElement>()
  const payload = shallowRef<T>()
  function open(value: T) {
    if (!element.value) throw new Error('Bind the dialog ref before opening')
    payload.value = value
    element.value.showModal()
  }
  function clear() {
    payload.value = undefined
  }
  function close() {
    element.value?.close()
    clear()
  }
  return { element, payload, open, close, clear }
}
