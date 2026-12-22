<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Tone } from '../composables/useCover'

defineProps<{ title: string; tone: Tone }>()
const { t } = useI18n()
</script>

<template>
  <figure class="preview" :aria-label="t('preview')">
    <div class="book" :data-tone="tone">
      <span>{{ title }}</span>
      <div class="imprint" aria-hidden="true"></div>
      <small>{{ t('brand') }}</small>
    </div>
    <figcaption>{{ t(`tones.${tone}`) }} · {{ t('size') }}</figcaption>
  </figure>
</template>

<style scoped lang="scss" src="@/assets/style/views/home/book-preview.scss"></style>
