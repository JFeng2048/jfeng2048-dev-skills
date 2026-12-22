import { ref, watch } from 'vue'

export function useSearch(initial = '', delay = 250) {
  const input = ref(initial)
  const keyword = ref(initial.trim())
  function submit() {
    keyword.value = input.value.trim()
  }
  watch(input, (_, __, onCleanup) => {
    const timer = setTimeout(submit, delay)
    onCleanup(() => clearTimeout(timer))
  })
  return { input, keyword, submit }
}
