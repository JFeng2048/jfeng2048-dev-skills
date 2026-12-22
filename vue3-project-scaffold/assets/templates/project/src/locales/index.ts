import { createI18n } from 'vue-i18n'
import zh from './zh-CN.json'
import en from './en.json'

export const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: 'zh-CN',
  messages: { 'zh-CN': zh, en },
})
