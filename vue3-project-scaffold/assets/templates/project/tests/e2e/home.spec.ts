import { test, expect } from '@playwright/test'

test('切换语言保留交互状态和窄屏布局', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.getByRole('radio', { name: '4' }).check()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Layout settings' })).toBeVisible()
  await expect(page.locator('[data-columns]')).toHaveAttribute('data-columns', '4')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  expect(errors).toEqual([])
})

test('长品牌名与标题不会挤掉切换按钮或覆盖相邻内容', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('heading').waitFor()
  const fits = await page.evaluate(async () => {
    await document.fonts.ready
    const title = document.querySelector('h1')!
    const brand = document.querySelector('header strong')!
    const button = document.querySelector('header button')!
    title.textContent = brand.textContent = 'LongUnbrokenName'.repeat(8)
    return (
      title.scrollWidth <= title.clientWidth + 1 &&
      brand.scrollWidth <= brand.clientWidth + 1 &&
      brand.getBoundingClientRect().right < button.getBoundingClientRect().left &&
      document.documentElement.scrollWidth <= window.innerWidth + 1
    )
  })
  expect(fits).toBe(true)
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})
