import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const tones = ['pine', 'lake', 'clay'] as const
export type Tone = (typeof tones)[number]

export function useCover() {
  const { t } = useI18n()
  const title = ref('')
  const tone = ref<Tone>('pine')
  const displayTitle = computed(() => title.value.trim() || t('defaultTitle'))
  const options = computed(() => tones.map((value) => ({ value, label: t(`tones.${value}`) })))
  return { title, tone, displayTitle, options }
}
