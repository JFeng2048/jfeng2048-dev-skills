import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('检查首屏可访问性及视觉变化', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => true))
  const issues = await new AxeBuilder({ page }).analyze()
  expect(
    issues.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
  ).toEqual([])
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, animations: 'disabled' })
})
