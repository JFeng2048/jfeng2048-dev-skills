import { computed, toValue, type MaybeRefOrGetter } from 'vue'

// UI visibility only. The API must enforce authorization independently.
export function usePermission(grants: MaybeRefOrGetter<readonly string[]>) {
  const active = computed(() => new Set(toValue(grants)))
  const can = (permission: string) => active.value.has(permission)
  return { can, all: (keys: string[]) => keys.every(can), any: (keys: string[]) => keys.some(can) }
}
