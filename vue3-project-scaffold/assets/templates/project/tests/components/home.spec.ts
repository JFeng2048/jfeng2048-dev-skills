import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { i18n } from '@/locales'
import HomeView from '@/views/home/HomeView.vue'
import cases from '../testdata/covers.json'

import { listCloths } from '@/api/cloths'
vi.mock('@/api/cloths', () => ({ listCloths: vi.fn() }))

it.each(cases)('封面显示 $title 和 $label', async ({ title, tone, label }) => {
  vi.mocked(listCloths).mockResolvedValueOnce(['pine', 'lake', 'clay'])
  const wrapper = mount(HomeView, { global: { plugins: [i18n] } })
  await flushPromises()
  await wrapper.get('input[type="radio"][value="' + tone + '"]').setValue(true)
  await wrapper.get('.title-field input').setValue(title)
  expect(wrapper.get('figure').text()).toContain(title)
  expect(wrapper.get('figcaption').text()).toContain(label)
  await wrapper.get('.title-field input').setValue('  ')
  expect(wrapper.get('figure').text()).toContain('沿途的风')
  wrapper.unmount()
})

it('加载失败后允许重试，并区分空结果', async () => {
  vi.mocked(listCloths).mockRejectedValueOnce(new Error('503')).mockResolvedValueOnce([])
  const wrapper = mount(HomeView, { global: { plugins: [i18n] } })
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('加载失败')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role="status"]').text()).toContain('暂无可选')
  expect(wrapper.find('figure').exists()).toBe(false)
  wrapper.unmount()
})
