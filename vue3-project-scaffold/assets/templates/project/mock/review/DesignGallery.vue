<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ChoiceGroup from '@/components/base/ChoiceGroup.vue'

const { t } = useI18n()
const selected = ref('A')
const options = ['A', 'B', 'C'].map((value) => ({ value, label: value }))
</script>

<template>
  <main class="gallery">
    <h1>{{ t('review.gallery') }}</h1>
    <RouterLink to="/">{{ t('home') }}</RouterLink>
    <h2>{{ t('review.colors') }}</h2>
    <div class="palette">
      <span v-for="name in ['paper', 'ink', 'muted', 'accent']" :key="name" :data-token="name">{{
        name
      }}</span>
    </div>
    <ChoiceGroup v-model="selected" name="sample" label="ChoiceGroup" :options="options" />
    <output>{{ selected }}</output>
    <p role="status">{{ t('review.empty') }}</p>
    <button type="button" disabled>{{ t('review.disabled') }}</button>
  </main>
</template>

<style scoped lang="scss" src="@/assets/style/review/gallery.scss"></style>
