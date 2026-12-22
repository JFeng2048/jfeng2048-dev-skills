<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import ChoiceGroup from '@/components/base/ChoiceGroup.vue'
import BookPreview from './components/BookPreview.vue'
import { useCover } from './composables/useCover'

const { t } = useI18n()
const { title, tone, displayTitle, options, loading, error, load } = useCover()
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
      <p v-if="loading" role="status">{{ t('loading') }}</p>
      <div v-else-if="error" role="alert">
        <p>{{ t('loadError') }}</p>
        <button class="retry" type="button" @click="load">{{ t('retry') }}</button>
      </div>
      <p v-else-if="!options.length" role="status">{{ t('empty') }}</p>
      <ChoiceGroup
        v-else-if="tone"
        v-model="tone"
        name="cloth"
        :label="t('cloth')"
        :options="options"
      >
        <template #default="{ option }">
          <span class="swatch" :data-tone="option.value"></span>
          {{ option.label }}
        </template>
      </ChoiceGroup>
    </section>
    <BookPreview v-if="tone" :title="displayTitle" :tone="tone" />
  </main>
</template>

<style scoped lang="scss" src="@/assets/style/views/home/home.scss"></style>
