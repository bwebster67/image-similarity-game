import { expect, test } from '@playwright/test'

test('the three sample scores remain independent across designs, pause and replay', async ({ page }) => {
  await page.goto('/centerpiece.html')
  const controls = page.getByRole('slider')
  await expect(controls).toHaveCount(3)
  await expect(page.getByTestId('head')).toHaveCount(3)
  await expect(page.getByText('210.0 / 300')).toBeVisible()
  await controls.first().press('Home')
  await controls.nth(1).press('ArrowLeft')
  await controls.last().press('End')
  await page.getByRole('button', { name: 'Pause' }).click()
  for (const name of ['Grove','Atomic','Sunburst']) {
    await page.getByRole('button', { name }).click()
    await expect(page.getByRole('img')).toHaveAccessibleName(name + ' holder with three flames, left to right: 0.0, 99.9, 100.0')
    await expect(page.getByText('199.9 / 300')).toBeVisible()
  }
  await page.getByRole('button', { name: 'Replay' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(page.getByText('199.9 / 300')).toBeVisible()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('reduced motion keeps the entire score range visible at text zoom', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/tabletop.html?study=centerpiece')
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  const controls = page.getByRole('slider')
  for (const key of ['End', 'Home']) {
    for (const i of [0,1,2]) await controls.nth(i).press(key)
    await expect(page.getByText(key === 'End' ? '300.0 / 300' : '0.0 / 300', { exact: true })).toBeVisible()
    await expect(page.getByTestId('head')).toHaveCount(3)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
