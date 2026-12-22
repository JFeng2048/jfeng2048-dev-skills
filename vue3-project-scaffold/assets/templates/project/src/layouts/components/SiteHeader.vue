<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n({ useScope: 'global' })

function switchLanguage() {
  locale.value = locale.value === 'zh-CN' ? 'en' : 'zh-CN'
}
</script>

<template>
  <header class="site-header">
    <strong>{{ t('brand') }}</strong>

    <button type="button" @click="switchLanguage">{{ t('switchLocale') }}</button>
  </header>
</template>

<style scoped lang="scss" src="@/assets/style/layouts/site-header.scss"></style>
