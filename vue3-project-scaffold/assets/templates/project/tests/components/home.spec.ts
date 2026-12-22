import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { i18n } from '@/locales'
import HomeView from '@/views/home/HomeView.vue'

it('更新预览布局', async () => {
  const view = mount(HomeView, { global: { plugins: [i18n] } })
  await view.get('input[value="4"]').setValue(true)
  expect(view.get('[data-columns]').attributes('data-columns')).toBe('4')
  view.unmount()
})
