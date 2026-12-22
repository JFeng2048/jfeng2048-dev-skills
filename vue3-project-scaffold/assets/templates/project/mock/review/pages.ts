import { i18n } from '@/locales'
import en from './en.json'
import zh from './zh-CN.json'
import { router } from '@/router'
i18n.global.mergeLocaleMessage('zh-CN', { review: zh })
i18n.global.mergeLocaleMessage('en', { review: en })
router.addRoute({
  path: '/__design-system',
  name: 'review-gallery',
  component: () => import('./DesignGallery.vue'),
})
