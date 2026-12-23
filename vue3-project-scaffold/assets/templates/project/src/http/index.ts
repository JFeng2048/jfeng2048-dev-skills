import { i18n } from '@/locales'
import { createClient } from '@/http/client'

export const http = createClient(() => i18n.global.locale.value)
