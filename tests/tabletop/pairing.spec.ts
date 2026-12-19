import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/tabletop.html?source=fixture')
  await expect(page.getByRole('group').getByRole('button')).toHaveCount(8)
})

test('join across corners, split, undo and clear in place', async ({ page, isMobile }) => {
  const cards = page.getByRole('group').getByRole('button')
  const apple = page.getByRole('button', { name: /^Apple,/ })
  const glass = page.getByRole('button', { name: /^Glass,/ })
  if (isMobile) { await apple.tap(); await glass.tap() }
  else { await apple.click(); await glass.click() }
  await expect(cards.nth(1)).toHaveAccessibleName(/Glass, paired with Apple/)
  await expect(apple).toHaveAccessibleName(/paired with Glass/)
  await expect(apple.locator('span')).toHaveCSS('outline-style', 'solid')
  await expect.poll(() => cards.evaluateAll(items => {
    const [left, right, third] = items.map(item => item.getBoundingClientRect())
    return left && right && third && Math.abs(right.left - left.right) < 3 && third.left - right.right > 6
  })).toBe(true)
  await glass.click()
  await expect(apple.locator('span')).toHaveCSS('outline-style', 'none')
  await expect(apple).toHaveAccessibleName(/available/)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(glass).toHaveAccessibleName(/paired with Apple/)
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(glass).toHaveAccessibleName(/paired with Apple/)
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByRole('button', { name: 'Clear deal' }).click()
  await expect(cards.last()).toHaveAccessibleName(/Glass, available/)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
})

test('keyboard, reduced motion, zoom and next deal leave storage untouched', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addStyleTag({ content: 'html {font-size:200%}' })
  const cards = page.getByRole('group').getByRole('button')
  const next = page.getByRole('button', { name: 'Next deal' })
  await expect(next).toBeDisabled()
  await cards.first().press('Enter')
  await page.keyboard.press('Escape')
  await expect(cards.first()).toHaveAttribute('aria-pressed', 'false')
  for (const index of [0,7,2,5,4,7,6,7]) await cards.nth(index).press('Space')
  await expect(cards.last()).toBeFocused()
  await expect(page.getByRole('img', { name: '4 of 4 pairs' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await next.press('Enter')
  await expect(cards.first()).toBeFocused()
  await expect(next).toBeDisabled()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})
