import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { i18n } from '@/locales'
import HomeView from '@/views/home/HomeView.vue'
import cases from '../testdata/covers.json'

it.each(cases)('封面显示 $title 和 $label', async ({ title, tone, label }) => {
  const wrapper = mount(HomeView, { global: { plugins: [i18n] } })
  await wrapper.get('input[type="radio"][value="' + tone + '"]').setValue(true)
  await wrapper.get('.title-field input').setValue(title)
  expect(wrapper.get('figure').text()).toContain(title)
  expect(wrapper.get('figcaption').text()).toContain(label)
  await wrapper.get('.title-field input').setValue('  ')
  expect(wrapper.get('figure').text()).toContain('沿途的风')
  wrapper.unmount()
})
