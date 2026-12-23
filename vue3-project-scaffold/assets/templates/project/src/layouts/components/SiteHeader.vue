<script setup lang="ts">
import Button from 'ant-design-vue/es/button'
import TranslationOutlined from '@ant-design/icons-vue/TranslationOutlined'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n({ useScope: 'global' })

function switchLanguage() {
  locale.value = locale.value === 'zh-CN' ? 'en' : 'zh-CN'
}
</script>

<template>
  <header class="site-header">
    <strong>{{ t('brand') }}</strong>

    <Button class="language" type="text" @click="switchLanguage">
      <template #icon><TranslationOutlined aria-hidden="true" /></template>
      {{ t('switchLocale') }}
    </Button>
  </header>
</template>

<style scoped lang="scss" src="@/assets/style/layouts/site-header.scss"></style>
