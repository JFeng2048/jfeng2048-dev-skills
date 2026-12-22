import { onScopeDispose, ref } from 'vue'

export function useConfirm() {
  const message = ref('')
  let resolve: ((accepted: boolean) => void) | undefined
  function answer(ok: boolean) {
    resolve?.(ok)
    resolve = undefined
    message.value = ''
  }
  function ask(prompt: string) {
    if (!prompt.trim()) throw new Error('A prompt is required')
    answer(false)
    message.value = prompt
    return new Promise<boolean>((done) => {
      resolve = done
    })
  }
  onScopeDispose(() => answer(false))
  return { message, ask, answer }
}
