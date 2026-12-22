import { expect, test } from '@playwright/test'
import { loadEnv } from 'vite'

test('静态站点无需连接业务服务', async ({ page, baseURL }) => {
  const issues: string[] = []
  const origin = new URL(baseURL!).origin
  page.on('pageerror', (error) => issues.push(error.message))
  page.on('websocket', (socket) => issues.push(socket.url()))
  await page.route('**/*', async (route) => {
    const req = route.request()
    if (
      new URL(req.url()).origin !== origin ||
      req.method() !== 'GET' ||
      ['xhr', 'fetch', 'eventsource'].includes(req.resourceType()) ||
      new URL(req.url()).pathname.startsWith('/api/')
    ) {
      issues.push(req.url())
      return route.abort()
    }
    return route.continue()
  })
  await page.goto('/')
  await page.getByRole('radio', { name: '2' }).check()
  await page.reload()
  await expect(page.getByRole('radio', { name: '3' })).toBeChecked()
  const toggle = page.getByRole('button', { name: '原型评审' })
  if (loadEnv('mock', process.cwd(), 'MOCK_').MOCK_REVIEW === 'true') {
    await toggle.click()
    await page.getByLabel('深色模式').check()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.getByRole('link', { name: '/__design-system' }).click()
    await expect(page.getByRole('heading', { name: '设计系统' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: '设计系统' })).toBeVisible()
  } else await expect(toggle).toHaveCount(0)
  expect(issues).toEqual([])
})
