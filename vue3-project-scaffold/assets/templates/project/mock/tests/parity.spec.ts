import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { expect, it } from 'vitest'
import { http } from '@/http'
import { routes } from '../routes'
import { settings } from '../settings'

// Same UI and contract on both paths. The test transport captures unregistered calls.
it('接口交接只改变请求去向，相同响应的可见内容与操作保持一致', async () => {
  const path = '/__contract_parity__'
  const key = 'GET ' + path
  const original = routes.get(key)
  const adapter = http.defaults.adapter
  const scenario = settings.scenario
  settings.scenario = 'success'
  const payload = { label: '长名称 LongUnbrokenIdentifier123456789' }
  let calls = 0
  http.defaults.adapter = async (config) => {
    calls++
    return { config, headers: {}, status: 200, statusText: 'OK', data: payload }
  }
  const read = async () => (await http.get<typeof payload>(path)).data
  const Content = defineComponent({
    setup() {
      const label = ref('')
      return () =>
        h(
          'button',
          {
            onClick: async () => {
              label.value = (await read()).label
            },
          },
          label.value,
        )
    },
  })
  async function render() {
    const view = mount(Content)
    try {
      await view.get('button').trigger('click')
      await expect.poll(() => view.text()).toBe(payload.label)
      return view.html()
    } finally {
      view.unmount()
    }
  }
  try {
    routes.set(key, () => ({ status: 200, body: payload }))
    const first = await render()
    expect(calls).toBe(0)
    routes.delete(key)
    expect(await render()).toBe(first)
    expect(calls).toBe(1)
  } finally {
    settings.scenario = scenario
    http.defaults.adapter = adapter
    if (original) routes.set(key, original)
    else routes.delete(key)
  }
})
