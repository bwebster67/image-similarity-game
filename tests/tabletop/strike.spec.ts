import { expect, test } from '@playwright/test'

test('only a rightward swipe lights the same match and carries it to centre', async ({ page }) => {
  await page.goto('/tabletop.html?study=strike')
  const strip = page.getByTestId('striker')
  const rect = await strip.boundingBox()
  if (!rect) throw new Error('Missing strike area')
  const head = page.getByTestId('head')
  const original = await head.elementHandle()
  const centre = () => head.evaluate(node => {
    const bounds = node.getBoundingClientRect()
    return bounds.x + bounds.width / 2
  })
  const start = await centre()
  expect(start).toBeCloseTo(rect.x + rect.width * .1, 0)
  const y = rect.y + rect.height * .15
  for (const distance of [5, rect.width * -.36, rect.width * .7]) {
    await page.mouse.move(start, y)
    await page.mouse.down()
    await page.mouse.move(start + distance, y, { steps: 4 })
    if (distance < 0) expect(await centre()).toBeCloseTo(start, 0)
    // WebKit may still be painting the penultimate pointermove when mouse.move returns.
    if (distance > 5) await expect.poll(async () => Math.abs(await centre() - start - distance)).toBeLessThan(2)
    await page.mouse.up()
    if (distance <= 5) {
      await expect(page.getByText('Light match')).toBeVisible()
      expect(await centre()).toBeCloseTo(start, 0)
    }
  }
  const heading = page.getByRole('heading')
  await expect(heading).toContainText('75.0 / 100')
  await expect.poll(centre).toBeCloseTo(rect.x + rect.width / 2, 0)
  expect(await head.evaluate((node, previous) => node === previous, original)).toBe(true)
  await expect(strip.locator('..')).toHaveCSS('opacity', '0')
  await page.getByText('Strike again').click()
  expect(await centre()).toBeCloseTo(start, 0)
  await page.getByText('Light match').press('Space')
  await expect(heading).toContainText('75.0 / 100')
  await page.getByRole('slider').press('End')
  await expect(heading).toContainText('100.0 / 100')
  await page.getByRole('slider').press('Home')
  await expect(heading).toContainText('0.0 / 100')
  await page.getByText('Strike again').click()
  await page.getByText('Show result now').click()
  await expect(heading).toContainText('0.0 / 100')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('reduced motion and instant reveal skip the flight', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/tabletop.html?study=strike')
  await page.getByText('Light match').click()
  await expect(page.getByRole('heading')).toBeFocused()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})
