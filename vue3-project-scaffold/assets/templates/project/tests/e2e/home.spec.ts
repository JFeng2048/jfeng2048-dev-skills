import { test, expect } from '@playwright/test'

test('选择书布、输入标题并切换语言', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.route('**/api/cloths', (route) =>
    route.fulfill({ path: 'tests/testdata/cloths.json' }),
  )
  await page.goto('/')
  await page.getByLabel('书名').fill('风从海上来')
  await page.getByRole('radio', { name: '湖蓝' }).check()
  await expect(page.locator('figure')).toContainText('湖蓝')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('figure')).toContainText('Lake')
  await expect(page.locator('figure')).toContainText('风从海上来')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  expect(errors).toEqual([])
})
