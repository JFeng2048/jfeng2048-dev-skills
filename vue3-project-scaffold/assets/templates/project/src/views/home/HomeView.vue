<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import ChoiceGroup from '@/components/base/ChoiceGroup.vue'
import BookPreview from './components/BookPreview.vue'
import { useCover } from './composables/useCover'

const { t } = useI18n()
const { title, tone, displayTitle, options } = useCover()
</script>

<template>
  <main class="home">
    <section>
      <p class="collection">{{ t('collection') }}</p>
      <h1>{{ t('headline') }}</h1>
      <p>{{ t('description') }}</p>
      <label class="title-field">
        {{ t('title') }}
        <input v-model="title" maxlength="22" :placeholder="t('defaultTitle')" />
      </label>
      <ChoiceGroup v-model="tone" name="cloth" :label="t('cloth')" :options="options">
        <template #default="{ option }">
          <span class="swatch" :data-tone="option.value"></span>
          {{ option.label }}
        </template>
      </ChoiceGroup>
    </section>
    <BookPreview :title="displayTitle" :tone="tone" />
  </main>
</template>

<style scoped lang="scss" src="@/assets/style/views/home/home.scss"></style>
