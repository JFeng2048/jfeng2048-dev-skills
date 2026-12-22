import { ref, shallowRef, type Ref } from 'vue'

export function useForm<T extends object>(
  initial: () => T,
  validate: (value: T) => Partial<Record<keyof T, string>>,
) {
  const model = ref(initial()) as Ref<T>
  const errors = shallowRef<Partial<Record<keyof T, string>>>({})
  const saving = ref(false)
  function reset() {
    model.value = initial()
    errors.value = {}
  }
  async function submit(write: (value: T) => Promise<void>) {
    if (saving.value) return false
    errors.value = validate(model.value)
    if (Object.keys(errors.value).length) return false
    saving.value = true
    try {
      await write(model.value)
      return true
    } finally {
      saving.value = false
    }
  }
  return { model, errors, saving, reset, submit }
}
