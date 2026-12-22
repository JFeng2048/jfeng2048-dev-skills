import { computed, ref } from 'vue'

export function usePagination(initialSize: number) {
  const page = ref(1)
  const size = ref(initialSize)
  const total = ref(0)
  const pages = computed(() => Math.ceil(total.value / size.value))
  function setPage(value: number) {
    page.value = Math.min(
      Math.max(1, pages.value),
      Number.isSafeInteger(value) ? Math.max(value, 1) : 1,
    )
  }
  function setSize(value: number) {
    if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('Invalid page size')
    size.value = value
    page.value = 1
  }
  setSize(initialSize)
  return { page, size, total, pages, setPage, setSize }
}
