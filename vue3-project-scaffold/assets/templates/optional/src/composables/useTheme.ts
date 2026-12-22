import { ref, watch } from 'vue'

export function useTheme(initial: 'light' | 'dark' = 'light') {
  const theme = ref(initial)
  watch(
    theme,
    (value) => {
      document.documentElement.dataset.theme = value
    },
    { immediate: true },
  )
  return { theme }
}
