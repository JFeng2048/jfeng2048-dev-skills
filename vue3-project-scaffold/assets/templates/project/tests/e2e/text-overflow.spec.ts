import { expect, test } from '@playwright/test'
import samples from '../testdata/long-text.json' with { type: 'json' }

test('图标和长名称共用一列，展开全文后相邻信息和操作仍可用', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('main').waitFor()
  // Use the app's real stylesheet without requiring a business table in the starter UI.
  await page.evaluate(async (values) => {
    await document.fonts.ready
    const region = document.createElement('div')
    region.className = 'table-scroll'
    region.dataset.testid = 'text-table'
    region.style.setProperty('--table-min-width', '36rem')
    region.innerHTML = `
      <table>
        <colgroup><col width="220"><col><col width="112"></colgroup>
        <thead><tr><th>Name</th><th>Info</th><th>Action</th></tr></thead>
        <tbody></tbody>
      </table>`
    const body = region.querySelector('tbody')!
    for (const value of values) {
      const row = body.insertRow()
      row.innerHTML = `
        <td><div class="cell-label">
          <svg width="32" height="32" aria-hidden="true"><circle cx="16" cy="16" r="16"/></svg>
          <details><summary class="text-ellipsis"></summary></details>
        </div></td>
        <td><span class="text-wrap"></span></td>
        <td><button type="button">Open</button></td>`
      row.querySelector('summary')!.textContent = value
      row.querySelector('.text-wrap')!.textContent = values.at(-1)!.repeat(2)
    }
    document.body.prepend(region)
  }, samples)

  const region = page.getByTestId('text-table')
  const rows = region.locator('tbody tr')
  for (const [index, value] of samples.entries()) {
    const row = rows.nth(index)
    const label = row.locator('summary')
    await expect(label).toHaveText(value)
    expect(
      await label.evaluate((el) => {
        const style = getComputedStyle(el)
        return (
          el.scrollWidth > el.clientWidth &&
          el.clientWidth > 0 &&
          style.textOverflow === 'ellipsis' &&
          style.overflowX === 'hidden'
        )
      }),
    ).toBe(true)

    for (const expanded of [false, true]) {
      if (expanded) await label.press('Enter')
      await expect(row.locator('details')).toHaveJSProperty('open', expanded)
      const geometry = await row.evaluate((tr) => {
        const icon = tr.querySelector('svg')!.getBoundingClientRect()
        const label = tr.querySelector('summary')!
        const rect = label.getBoundingClientRect()
        const [first, info, action] = tr.querySelectorAll('td')
        const infoRect = info!.getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(info!)
        const lines = [...range.getClientRects()]
        return {
          iconWidth: icon.width,
          infoFits:
            lines.length > 1 &&
            lines.every(
              (line) => line.left >= infoRect.left - 1 && line.right <= infoRect.right + 1,
            ),
          separated: icon.right < rect.left && rect.right <= infoRect.left,
          cellsFit: [first!, info!, action!].every(
            (cell) => cell.scrollWidth <= cell.clientWidth + 1,
          ),
          labelFits:
            label.scrollWidth <= label.clientWidth + 1 &&
            label.scrollHeight <= label.clientHeight + 1,
        }
      })
      expect(geometry).toEqual({
        iconWidth: 32,
        infoFits: true,
        separated: true,
        cellsFit: true,
        labelFits: expanded,
      })
      await row.getByRole('button').click({ trial: true })
    }
    await label.click()
    await expect(row.locator('details')).toHaveJSProperty('open', false)
  }
  expect(
    await region.evaluate((el) => {
      const root = document.documentElement
      return (
        root.scrollWidth <= root.clientWidth + 1 &&
        (el.scrollWidth <= el.clientWidth || getComputedStyle(el).overflowX === 'auto')
      )
    }),
  ).toBe(true)
})
