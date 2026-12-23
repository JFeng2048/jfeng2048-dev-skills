<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ConfigProvider from 'ant-design-vue/es/config-provider'
import enUS from 'ant-design-vue/es/locale/en_US'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import SiteHeader from '@/layouts/components/SiteHeader.vue'

const { locale } = useI18n({ useScope: 'global' })
const uiLocale = computed(() => (locale.value === 'zh-CN' ? zhCN : enUS))
const tokens = getComputedStyle(document.documentElement)
const theme = {
  token: {
    colorPrimary: tokens.getPropertyValue('--accent').trim(),
    borderRadius: parseFloat(tokens.getPropertyValue('--control-radius')),
  },
}
</script>

<template>
  <ConfigProvider :locale="uiLocale" :theme="theme">
    <SiteHeader />
    <RouterView />
  </ConfigProvider>
</template>
