import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

const greedyPairs = [['Apple', 'Pear'], ['Lemon', 'Banana'], ['Mug', 'Teapot'], ['Bottle', 'Glass']]
const standardKey = 'matchbox.progress.v1:practice:synthetic-twelve:2'
const optimalPairs = [['Apple', 'Lemon'], ['Pear', 'Banana'], ['Mug', 'Bottle'], ['Teapot', 'Glass']]

async function tabTo(page: Page, target: Locator) {
  for (let count = 0; count < 40; count += 1) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  throw new Error('Keyboard could not reach target within one board traversal')
}

test('select, remove, select and submit reveals the exact synthetic comparison', async ({ page, baseURL }, testInfo) => {
  const errors: string[] = []
  const externalRequests: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== baseURL) externalRequests.push(request.url())
  })

  await page.goto('/?mode=fixture')
  await expect(page.getByRole('button', { name: 'Open The greedy trap', exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('library.png'), fullPage: true })
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page).toHaveTitle('Matchbox · Local prototype')
  await expect(page.getByRole('heading', { name: 'Matchbox', level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
  const grid = await page.locator('button[data-paired]').evaluateAll((cards) => cards.map((card) => {
    const bounds = card.getBoundingClientRect()
    return { x: Math.round(bounds.x), y: Math.round(bounds.y) }
  }))
  expect(new Set(grid.map((card) => card.x)).size).toBe(4)
  expect(new Set(grid.map((card) => card.y)).size).toBe(2)
  const submit = page.getByRole('button', { name: 'Submit final pairs' })
  await expect(submit).toBeDisabled()
  await expect(page.getByRole('heading', { name: 'One best arrangement' })).toHaveCount(0)
  await expect(page.getByText('95 units', { exact: true })).toHaveCount(0)
  await expect.poll(() => page.locator('img').evaluateAll((images) => images.every((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0))).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('board.png'), fullPage: true })
  await page.getByRole('button', { name: 'Apple, available' }).click()
  await page.getByRole('button', { name: 'Pear, available' }).click()
  await expect(page.getByRole('button', { name: 'Apple, paired with Pear, pair 1. Show pair' })).toContainText('Pair 1')
  await page.getByRole('button', { name: 'Apple, paired with Pear, pair 1. Show pair' }).click()
  await expect(page.getByRole('button', { name: 'Remove Apple and Pear' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Apple, available' })).toBeFocused()
  await expect(page.getByText('0 of 4 pairs')).toBeVisible()
  for (const pair of greedyPairs) {
    for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  }
  await expect(page.getByText('4 of 4 pairs')).toBeVisible()
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Your result' })).toBeFocused()
  await expect(page.getByRole('status', { name: 'Game status' })).toContainText('61.1 out of 100.')
  await expect(page.getByText('Your total: 240 units', { exact: true })).toBeVisible()
  await expect(page.getByText('Optimum: 330 units', { exact: true })).toBeVisible()
  await expect(page.getByText(/Random matching expectation: 98.571 units/)).toBeVisible()
  const player = page.getByRole('region', { name: 'Your submitted pairs' })
  const best = page.getByRole('region', { name: 'One best arrangement' })
  await expect(player.getByRole('listitem')).toHaveCount(4)
  await expect(player.getByText('95 units', { exact: true })).toHaveCount(2)
  await expect(player.getByText('25 units', { exact: true })).toHaveCount(2)
  await expect(best.getByText('85 units', { exact: true })).toHaveCount(2)
  await expect(best.getByText('80 units', { exact: true })).toHaveCount(2)
  await expect(submit).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Remove / })).toHaveCount(0)
  await page.screenshot({ path: testInfo.outputPath('results.png'), fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const original = await page.evaluate((key) => localStorage.getItem(key), standardKey)
  expect(original).not.toBeNull()
  await page.reload()
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeVisible()
  await expect(page.getByText('Your total: 240 units', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Replay in practice mode' }).click()
  await expect(page.getByText('Unranked practice replay.', { exact: true })).toBeVisible()
  for (const pair of optimalPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByRole('heading', { name: 'Practice result', exact: true })).toBeFocused()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), standardKey)).toBe(original)
  await page.getByRole('button', { name: 'Return to library', exact: true }).click()
  await expect(page.getByText('1 of 2 practice puzzles completed. Tutorial progress is separate.', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
  expect(externalRequests).toEqual([])
})

test('keyboard-only selection, Escape, and perfect submission reflow at 200% text size', async ({ page }) => {
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Apple, available' })).toBeVisible()
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  const apple = page.getByRole('button', { name: /^Apple, / })
  await tabTo(page, apple)
  expect(await apple.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('solid')
  await page.keyboard.press('Space')
  await expect(apple).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(apple).toHaveAttribute('aria-pressed', 'false')
  for (const pair of optimalPairs) {
    for (const label of pair) {
      await tabTo(page, page.getByRole('button', { name: `${label}, available` }))
      await page.keyboard.press('Enter')
    }
  }
  const submit = page.getByRole('button', { name: 'Submit final pairs' })
  await tabTo(page, submit)
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'Your result' })).toBeFocused()
  await expect(page.getByRole('status', { name: 'Game status' })).toContainText('100.0 out of 100.')
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('clear requires confirmation and selection can be cancelled twice', async ({ page }) => {
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  const apple = page.getByRole('button', { name: /^Apple, / })
  await apple.click()
  await apple.click()
  await expect(apple).toHaveAttribute('aria-pressed', 'false')
  await apple.click()
  await page.getByRole('button', { name: 'Pear, available' }).click()
  await page.getByRole('button', { name: 'Clear all pairs' }).click()
  await expect(page.getByRole('button', { name: 'Keep my pairs' })).toBeFocused()
  await page.getByRole('button', { name: 'Keep my pairs' }).click()
  await expect(page.getByText('1 of 4 pairs')).toBeVisible()
  await page.getByRole('button', { name: 'Clear all pairs' }).click()
  await page.getByRole('button', { name: 'Confirm clear' }).click()
  await expect(page.getByText('0 of 4 pairs')).toBeVisible()
  await expect(apple).toBeFocused()
  await expect(page.getByRole('button', { name: 'Submit final pairs' })).toBeDisabled()
})

test('invalid static puzzle fails closed and retry loads a validated board', async ({ page }) => {
  let requests = 0
  await page.route('**/demo/standard-v2.json', async (route) => {
    requests += 1
    if (requests === 1) await route.fulfill({ json: { schemaVersion: 99 } })
    else await route.continue()
  })
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('No result was created')
  await expect(page.getByRole('button', { name: 'Submit final pairs' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Return to library and retry' }).click()
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
})

test('draft reload preserves order and pairs while clearing selection and undo', async ({ page }) => {
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  const order = await page.getByRole('button', { name: /, available$/ }).allTextContents()
  await page.getByRole('button', { name: 'Apple, available' }).click()
  await page.getByRole('button', { name: 'Pear, available' }).click()
  await page.getByRole('button', { name: 'Lemon, available' }).click()
  await expect(page.getByRole('button', { name: 'Undo last edit' })).toBeEnabled()
  await page.reload()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByText('1 of 4 pairs', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lemon, available' })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('button', { name: 'Undo last edit' })).toBeDisabled()
  const restored = await page.locator('button[data-paired]').allTextContents()
  expect(restored.map((text) => text.replace(/Pair 1|Available/g, '').trim())).toEqual(order.map((text) => text.replace('Available', '').trim()))
})

test('tutorial can be skipped, revisited and completed separately from both practice boards', async ({ page }) => {
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
  await expect(page.getByRole('heading', { name: 'Think about the whole arrangement' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip tutorial' }).click()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('button', { name: 'Open tutorial', exact: true }).click()
  for (const pair of optimalPairs.slice(0, 4)) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Return to library', exact: true }).click()
  await expect(page.getByText('0 of 2 practice puzzles completed. Tutorial progress is separate.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Open tutorial', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next puzzle' }).click()
  for (const pair of optimalPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next puzzle' }).click()
  await expect(page.getByRole('heading', { name: 'More than one best', exact: true })).toBeVisible()
  for (const pair of optimalPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Return to library', exact: true }).click()
  await expect(page.getByText('2 of 2 practice puzzles completed. Tutorial progress is separate.', { exact: true })).toBeVisible()
})

test('undo create/remove keeps distinct pair colors and numbered partner state consistent', async ({ page }) => {
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  for (const pair of greedyPairs.slice(0, 2)) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  const apple = page.getByRole('button', { name: /^Apple, / })
  const pear = page.getByRole('button', { name: /^Pear, / })
  const lemon = page.getByRole('button', { name: /^Lemon, / })
  const color = (element: HTMLElement | SVGElement) => getComputedStyle(element).backgroundColor
  expect(await apple.evaluate(color)).toBe(await pear.evaluate(color))
  expect(await apple.evaluate(color)).not.toBe(await lemon.evaluate(color))
  await page.getByRole('button', { name: 'Remove Apple and Pear' }).click()
  await page.getByRole('button', { name: 'Undo last edit' }).click()
  await expect(apple).toHaveAccessibleName('Apple, paired with Pear, pair 1. Show pair')
  await expect(lemon).toContainText('Pair 2')
  await page.getByRole('button', { name: 'Undo last edit' }).click()
  await expect(lemon).toHaveAccessibleName('Lemon, available')
  await expect(page.getByText('1 of 4 pairs', { exact: true })).toBeVisible()
})

test('blocked storage allows completing and replaying in memory with a visible warning', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } })
  })
  await page.goto('/?mode=fixture')
  await expect(page.getByRole('alert')).toContainText('only in this session')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  for (const pair of greedyPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Your total: 240 units', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Replay in practice mode' }).click()
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeVisible()
  await expect(page.getByText('Your total: 240 units', { exact: true })).toBeVisible()
})

test('corrupt progress requires explicit targeted reset and never silently overwrites', async ({ page }) => {
  await page.addInitScript((key) => { localStorage.setItem(key, '{broken'); localStorage.setItem('unrelated', 'keep') }, standardKey)
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('not been overwritten')
  await page.getByRole('button', { name: 'Reset affected progress' }).click()
  await expect(page.getByRole('button', { name: 'Keep saved data' })).toBeFocused()
  await page.getByRole('button', { name: 'Keep saved data' }).click()
  expect(await page.evaluate((key) => localStorage.getItem(key), standardKey)).toBe('{broken')
  await page.getByRole('button', { name: 'Reset affected progress' }).click()
  await page.getByRole('button', { name: 'Confirm reset progress' }).click()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
  expect(await page.evaluate(() => localStorage.getItem('unrelated'))).toBe('keep')
})

test('broken image uses a labeled placeholder and still permits a complete score', async ({ page }) => {
  await page.route('**/demo/assets/apple.svg', (route) => route.abort())
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Apple, available' })).toContainText('Image unavailable')
  await expect(page.getByRole('status', { name: 'Game status' })).toContainText('content repair')
  for (const pair of optimalPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
})

test('invalid library is recoverable and rules and credits remain available', async ({ page }) => {
  let bad = true
  await page.route('**/demo/index-v2.json', async (route) => {
    if (bad) await route.fulfill({ json: { schemaVersion: 99 } })
    else await route.continue()
  })
  await page.goto('/?mode=fixture')
  await expect(page.getByRole('alert')).toContainText('index is missing or invalid')
  await page.getByRole('button', { name: 'Rules', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Rules', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Credits', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Credits and data status' })).toBeFocused()
  await expect(page.getByText(/No third-party artwork, photographs, embeddings or labels are used in this demo/)).toBeVisible()
  bad = false
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Open The greedy trap', exact: true })).toBeVisible()
})

test('quota failure after a readable load switches to visible in-memory progress', async ({ page }) => {
  await page.goto('/?mode=fixture')
  await expect(page.getByRole('button', { name: 'Open The greedy trap', exact: true })).toBeVisible()
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Quota exceeded', 'QuotaExceededError') }
  })
  await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('only in this session')
  for (const pair of greedyPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).click()
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Your total: 240 units', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Return to library', exact: true }).click()
  await expect(page.getByText('1 of 2 practice puzzles completed. Tutorial progress is separate.', { exact: true })).toBeVisible()
})

test.describe('touch interaction', () => {
  test.use({ hasTouch: true })
  test('native touch targets pair, remove and submit a complete board', async ({ page }) => {
    await page.goto('/?mode=fixture')
    await page.getByRole('button', { name: 'Open The greedy trap', exact: true }).tap()
    await page.getByRole('button', { name: 'Apple, available' }).tap()
    await page.getByRole('button', { name: 'Pear, available' }).tap()
    await page.getByRole('button', { name: 'Remove Apple and Pear' }).tap()
    await expect(page.getByText('0 of 4 pairs', { exact: true })).toBeVisible()
    for (const pair of greedyPairs) for (const label of pair) await page.getByRole('button', { name: `${label}, available` }).tap()
    expect(await page.getByRole('button').evaluateAll((buttons) => buttons.every((button) => {
      const bounds = button.getBoundingClientRect()
      return bounds.width >= 44 && bounds.height >= 44
    }))).toBe(true)
    await page.getByRole('button', { name: 'Submit final pairs' }).tap()
    await expect(page.getByText('Your total: 240 units', { exact: true })).toBeVisible()
  })
})
