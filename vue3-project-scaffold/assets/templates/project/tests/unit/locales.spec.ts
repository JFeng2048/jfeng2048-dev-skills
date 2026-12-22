import { expect, it } from 'vitest'
import { i18n } from '@/locales'

function keys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object') return [prefix]
  return Object.entries(value)
    .flatMap(([k, v]) => keys(v, prefix + '.' + k))
    .sort()
}
it('所有语言的词条结构一致', () => {
  const locales = i18n.global.availableLocales
  const reference = keys(i18n.global.getLocaleMessage(locales[0]!))
  for (const locale of locales)
    expect(keys(i18n.global.getLocaleMessage(locale)), locale).toEqual(reference)
})
