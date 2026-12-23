import { expect, test } from '@playwright/test'

test('各视口没有数据来源提示或页面横向溢出', async ({ page }, info) => {
  const widths = info.project.name === 'mobile' ? [320, 375] : [768, 1024, 1280, 1440, 1920]
  const sourceHint =
    /模拟数据|模拟模式|原型评审|演示数据|\bmock\b|模拟接口|原型预览|演示模式|demo data/i
  await page.goto('/')
  await page.getByRole('main').waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => true))
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.locator('body').innerText()).not.toMatch(sourceHint)
    expect(await page.title()).not.toMatch(sourceHint)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width + 1)
    await page.getByRole('button', { name: 'English' }).click({ trial: true })
  }
})
