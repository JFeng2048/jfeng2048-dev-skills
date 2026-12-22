import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import zh from './zh-CN.json'
import en from './en.json'

export const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: 'zh-CN',
  messages: { 'zh-CN': zh, en },
})

watch(
  i18n.global.locale,
  (locale) => {
    document.documentElement.lang = locale
    document.title = i18n.global.t('brand')
  },
  { immediate: true },
)
