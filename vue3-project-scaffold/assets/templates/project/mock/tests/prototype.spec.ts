import { expect, test } from '@playwright/test'
import { loadEnv } from 'vite'

const { MOCK_SCENARIO } = loadEnv('mock', process.cwd(), 'MOCK_')

test('静态原型独立加载和刷新，无需后端请求', async ({ page }) => {
  const network: string[] = []
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (['fetch', 'xhr'].includes(request.resourceType())) network.push(request.url())
  })

  // No page.route here: only the files from dist-mock are served.
  await page.goto('/')
  if (MOCK_SCENARIO === 'error') {
    await expect(page.getByRole('alert')).toContainText('加载失败')
  } else if (MOCK_SCENARIO === 'empty') {
    await expect(page.getByRole('status')).toHaveText('暂无可选书布')
  } else {
    await page.getByRole('radio', { name: '湖蓝' }).check()
    await expect(page.locator('figure')).toContainText('湖蓝')
    await page.reload()
    await expect(page.getByRole('radio', { name: '松绿' })).toBeChecked()
  }
  expect(errors).toEqual([])
  expect(network).toEqual([])
})
