import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { loadEnv } from 'vite'

test('评审工具仅在显式开启时加载', async ({ page }) => {
  await page.goto('/')
  const toggle = page.getByRole('button', { name: '原型评审' })
  const review = loadEnv('development', process.cwd(), 'MOCK_').MOCK_REVIEW === 'true'
  if (review && existsSync('mock/routes.ts')) {
    await toggle.click()
    await page.getByLabel('深色模式').check()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.getByRole('link', { name: '/__design-system' }).click()
    await expect(page.getByRole('heading', { name: '设计系统' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: '设计系统' })).toBeVisible()
  } else await expect(toggle).toHaveCount(0)
})
