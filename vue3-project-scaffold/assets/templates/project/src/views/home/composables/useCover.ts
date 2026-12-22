import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { listCloths, type Tone } from '@/api/cloths'
import { useLatestQuery } from '@/composables/useLatestQuery'

export function useCover() {
  const { t } = useI18n()
  const title = ref('')
  const tone = ref<Tone>()
  const displayTitle = computed(() => title.value.trim() || t('defaultTitle'))
  const { data, error, loading, run } = useLatestQuery((_: void, signal) => listCloths(signal))
  const options = computed(() =>
    (data.value ?? []).map((value) => ({
      value,
      label: t(`tones.${value}`),
    })),
  )

  async function load() {
    await run()
    tone.value = data.value?.[0]
  }

  onMounted(load)
  return { title, tone, displayTitle, options, error, loading, load }
}
