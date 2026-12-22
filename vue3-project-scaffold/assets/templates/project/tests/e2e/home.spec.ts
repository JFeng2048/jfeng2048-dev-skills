import { test, expect } from '@playwright/test'

test('切换语言保留交互状态和窄屏布局', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.getByRole('radio', { name: '4' }).check()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Layout preview' })).toBeVisible()
  await expect(page.locator('[data-columns]')).toHaveAttribute('data-columns', '4')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  expect(errors).toEqual([])
})
