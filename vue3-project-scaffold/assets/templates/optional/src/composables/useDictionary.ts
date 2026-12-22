import { computed, toValue, type MaybeRefOrGetter } from 'vue'

type Entry<K> = { value: K; label: string; tone?: string }
export function useDictionary<K extends string | number>(
  entries: MaybeRefOrGetter<readonly Entry<K>[]>,
  fallback: (code: K) => string,
) {
  const index = computed(() => new Map(toValue(entries).map((row) => [row.value, row])))
  const lookup = (code: K) =>
    index.value.get(code) ?? { value: code, label: fallback(code), tone: 'neutral' }
  return { lookup }
}
